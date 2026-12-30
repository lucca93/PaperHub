// Map logic: placing, areas, places and routes. Knows neither turns nor the score.
//
// A cell is a number: y * 15 + x. A variant is tile * 4 + rotation.
// createBoard builds a mutable map of flat lists from state.tiles:
//   variant[cell]   variant or -1            building[cell]  building id or null
//   owner[cell]     seat or -1               index[cell]     position in state.tiles or -1
//   cells           occupied cells           reach           cells with a building that also has influence around it
//
// Trial placement for the computer opponent, without copying the state:
//   const board = createBoard(state.tiles), free = frontier(board)
//   for (const spot of placementsOf(board, tile, free)) for (const rot of spot.rots) {
//       put(board, spot.cell, tile, rot)
//       touching(board, spot.cell)                               // sides that have grown together
//       freshRoutes(board, spot.cell, state.routes, boost)       // new routes including points
//       regionsAt(board, spot.cell)                              // areas: size, open, key
//       areaGains(board, region, players, false)                 // who would receive how much
//       take(board, spot.cell)                                   // everything back as before
//   }
// Buildings are tried out the same way: setBuilding(board, cell, "burg", seat), then setBuilding(board, cell, null, -1).
// boost is provided by routeBoost(state) from engine.mjs. put and take have to behave like brackets.

import { TILES, LANDMARKS, edgeAt, partsOf, plainRotation } from "./tiles.mjs"
import { kindOf } from "./buildings.mjs"
import { BALANCE } from "./balance.mjs"

export const SIZE = 15
export const CELLS = SIZE * SIZE

export function cellOf(x, y) { return y * SIZE + x }
export function pointOf(cell) { return { x: cell % SIZE, y: Math.floor(cell / SIZE) } }

// NEAR[cell * 4 + direction]: neighbouring cell in the order north, east, south, west, -1 at the edge
export const NEAR = []
// AROUND[cell]: the up to eight cells around it
export const AROUND = []
for (let cell = 0; cell < CELLS; cell++) {
    const x = cell % SIZE, y = Math.floor(cell / SIZE)
    NEAR.push(y > 0 ? cell - SIZE : -1, x < SIZE - 1 ? cell + 1 : -1, y < SIZE - 1 ? cell + SIZE : -1, x > 0 ? cell - 1 : -1)
    const ring = []
    for (let v = y - 1; v <= y + 1; v++) {
        for (let u = x - 1; u <= x + 1; u++) if (u >= 0 && v >= 0 && u < SIZE && v < SIZE && (u !== x || v !== y)) ring.push(cellOf(u, v))
    }
    AROUND.push(ring)
}

// Building sites around the just-placed tile: the cell itself, the eight around it and, with reach 2, one further in each of the four directions
export function buildCells(cell, reach) {
    const cells = AROUND[cell].concat(cell)
    if (reach > 1) for (let d = 0; d < 4; d++) {
        const near = NEAR[cell * 4 + d], far = near < 0 ? -1 : NEAR[near * 4 + d]
        if (far >= 0) cells.push(far)
    }
    return cells
}

const MEADOW = 0, FOREST = 1, MOUNTAIN = 2, LETTERS = "WFBSRM"

// precomputed per variant and direction (variant * 4 + direction)
const EDGES = []        // landscape as a position in LETTERS
const LINKS = []        // sides of the same part as a bit mask, 0 for meadow
const ROADS = []        // per variant: road sides as a bit mask
const WATERS = []       // per variant: water sides as a bit mask
const ROTATIONS = []    // per tile: distinguishable rotations
TILES.forEach(tile => {
    const parts = partsOf(tile), rotations = []
    for (let rot = 0; rot < 4; rot++) {
        const masks = [0, 0, 0, 0]
        let road = 0, water = 0
        for (const part of parts) {
            let mask = 0
            for (const side of part.sides) mask |= 1 << (side + rot) % 4
            for (const side of part.sides) masks[(side + rot) % 4] = mask
            if (part.kind === "S") road |= mask
            if (part.kind === "A") water |= mask
        }
        for (let d = 0; d < 4; d++) {
            EDGES.push(LETTERS.indexOf(edgeAt(tile, rot, d)))
            LINKS.push(masks[d])
        }
        ROADS.push(road)
        WATERS.push(water)
        if (plainRotation(tile, rot) === rot) rotations.push(rot)
    }
    ROTATIONS.push(rotations)
})

export function createBoard(tiles) {
    const board = { variant: [], building: [], owner: [], index: [], cells: [], reach: [] }
    for (let cell = 0; cell < CELLS; cell++) {
        board.variant.push(-1)
        board.building.push(null)
        board.owner.push(-1)
        board.index.push(-1)
    }
    for (let i = 0; i < tiles.length; i++) {
        const entry = tiles[i], cell = cellOf(entry.x, entry.y)
        put(board, cell, entry.tile, entry.rot)
        board.index[cell] = i
        if (entry.building) setBuilding(board, cell, entry.building.kind, entry.building.owner)
    }
    return board
}

export function put(board, cell, tile, rot) {
    board.variant[cell] = tile * 4 + rot
    board.cells.push(cell)
}

export function take(board, cell) {
    board.variant[cell] = -1
    board.cells.pop()
}

export function setBuilding(board, cell, kind, owner) {
    if (board.building[cell] !== null && kindOf(board.building[cell]).reach) board.reach.splice(board.reach.indexOf(cell), 1)
    if (kind !== null && kindOf(kind).reach) board.reach.push(cell)
    board.building[cell] = kind
    board.owner[cell] = owner
}

export function tileAt(board, cell) { return TILES[board.variant[cell] >> 2] }

// ---- Placing ----

// free cells that border at least one tile
export function frontier(board) {
    const found = []
    for (let cell = 0; cell < CELLS; cell++) {
        if (board.variant[cell] >= 0) continue
        for (let d = 0; d < 4; d++) {
            const near = NEAR[cell * 4 + d]
            if (near >= 0 && board.variant[near] >= 0) { found.push(cell); break }
        }
    }
    return found
}

export function fits(board, cell, tile, rot) {
    if (board.variant[cell] >= 0) return false
    const own = (tile * 4 + rot) * 4
    let touched = false
    for (let d = 0; d < 4; d++) {
        const near = NEAR[cell * 4 + d]
        if (near < 0) continue
        const other = board.variant[near]
        if (other < 0) continue
        if (EDGES[own + d] !== EDGES[other * 4 + (d + 2) % 4]) return false
        touched = true
    }
    return touched
}

export function hasNeighbour(board, cell) {
    for (let d = 0; d < 4; d++) {
        const near = NEAR[cell * 4 + d]
        if (near >= 0 && board.variant[near] >= 0) return true
    }
    return false
}

// [{ cell, rots }] in cell order, free comes from frontier
export function placementsOf(board, tile, free) {
    const found = [], turns = ROTATIONS[tile]
    for (let i = 0; i < free.length; i++) {
        let rots = null
        for (let r = 0; r < turns.length; r++) {
            if (!fits(board, free[i], tile, turns[r])) continue
            if (rots) rots.push(turns[r])
            else rots = [turns[r]]
        }
        if (rots) found.push({ cell: free[i], rots: rots })
    }
    return found
}

export function fitsAnywhere(board, tile, free) {
    const turns = ROTATIONS[tile]
    for (let i = 0; i < free.length; i++) for (let r = 0; r < turns.length; r++) if (fits(board, free[i], tile, turns[r])) return true
    return false
}

// sides at which something other than meadow grows together
export function touching(board, cell) {
    const own = board.variant[cell] * 4
    let sides = 0
    for (let d = 0; d < 4; d++) {
        const near = NEAR[cell * 4 + d]
        if (near >= 0 && board.variant[near] >= 0 && EDGES[own + d] !== MEADOW) sides++
    }
    return sides
}

// ---- Areas ----

// Counter instead of clearing: a mark only counts if it matches the current number.
const sideMark = [], cellMark = []
for (let i = 0; i < CELLS * 4; i++) sideMark.push(0)
for (let i = 0; i < CELLS; i++) cellMark.push(0)
let stamp = 0
const nodes = []        // working memory for the search

// Connected forest or connected mountains starting from one side.
//   kind "F" | "B", cells: cells without repetition, size: their number, open: open sides,
//   key: smallest number cell * 4 + direction, always stays the same for a completed area
export function regionFrom(board, cell, side) {
    const cells = []
    let open = 0, key = cell * 4 + side, used = 0
    stamp++
    nodes[used++] = key
    while (used > 0) {
        const node = nodes[--used]
        if (sideMark[node] === stamp) continue
        const at = node >> 2, mask = LINKS[board.variant[at] * 4 + (node & 3)]
        if (cellMark[at] !== stamp) { cellMark[at] = stamp; cells.push(at) }
        for (let d = 0; d < 4; d++) {
            if (!(mask & 1 << d)) continue
            const here = at * 4 + d
            sideMark[here] = stamp
            if (here < key) key = here
            const near = NEAR[here]
            if (near < 0) continue
            if (board.variant[near] < 0) open++
            else nodes[used++] = near * 4 + (d + 2) % 4
        }
    }
    return { kind: EDGES[board.variant[cell] * 4 + side] === FOREST ? "F" : "B", cells: cells, size: cells.length, open: open, key: key }
}

// the different areas a tile belongs to
export function regionsAt(board, cell) {
    const found = [], own = board.variant[cell] * 4
    let seen = 0
    for (let d = 0; d < 4; d++) {
        const terrain = EDGES[own + d]
        if (seen & 1 << d || terrain !== FOREST && terrain !== MOUNTAIN) continue
        found.push(regionFrom(board, cell, d))
        for (let other = d; other < 4; other++) if (sideMark[cell * 4 + other] === stamp) seen |= 1 << other
    }
    return found
}

export function allRegions(board) {
    const found = [], seen = {}
    for (let i = 0; i < board.cells.length; i++) {
        const cell = board.cells[i], own = board.variant[cell] * 4
        for (let d = 0; d < 4; d++) {
            const terrain = EDGES[own + d]
            if (terrain !== FOREST && terrain !== MOUNTAIN || seen[cell * 4 + d]) continue
            const region = regionFrom(board, cell, d)
            for (let c = 0; c < region.cells.length; c++) {
                for (let side = 0; side < 4; side++) if (sideMark[region.cells[c] * 4 + side] === stamp) seen[region.cells[c] * 4 + side] = true
            }
            found.push(region)
        }
    }
    return found
}

// Influence per seat. Each building counts once, with reach also from the neighbouring cell.
export function influenceOf(board, region, players) {
    const sums = []
    for (let i = 0; i < players; i++) sums.push(0)
    const cells = region.cells
    for (let i = 0; i < cells.length; i++) {
        const kind = board.building[cells[i]]
        if (kind !== null && !kindOf(kind).reach) sums[board.owner[cells[i]]] += BALANCE.buildings[kind].influence
    }
    for (let i = 0; i < board.reach.length; i++) {
        const from = board.reach[i], x = from % SIZE, y = Math.floor(from / SIZE)
        for (let c = 0; c < cells.length; c++) {
            const dx = cells[c] % SIZE - x, dy = Math.floor(cells[c] / SIZE) - y
            if (dx > 1 || dx < -1 || dy > 1 || dy < -1) continue
            sums[board.owner[from]] += BALANCE.buildings[board.building[from]].influence
            break
        }
    }
    return sums
}

// seats with the greatest influence, empty without buildings
export function leadersOf(sums) {
    const most = Math.max.apply(null, sums), found = []
    if (most > 0) for (let i = 0; i < sums.length; i++) if (sums[i] === most) found.push(i)
    return found
}

// [{ player, points }] for an area, half for open areas at the end
export function areaGains(board, region, players, half) {
    if (region.size < BALANCE.areaMinimum) return []
    const leaders = leadersOf(influenceOf(board, region, players))
    let points = Math.min(BALANCE.areaCap, region.size * BALANCE.areaPoints)
    if (half) points = Math.floor(points / 2)
    if (leaders.length > 1) points = Math.ceil(points / 2)
    return leaders.map(player => ({ player: player, points: points }))
}

// Figures of all areas for the overview and contracts:
//   [{ kind: "F" | "B", size, open, key, cells, influence: [per seat], leaders: [seat], label }]
// Areas bring points from BALANCE.areaMinimum on. label is a cell without a building near the middle, or -1.
export function regionFacts(board, players) {
    const taken = []
    return allRegions(board).map(region => {
        const influence = influenceOf(board, region, players), middle = [0, 0]
        for (const cell of region.cells) { middle[0] += cell % SIZE / region.size; middle[1] += Math.floor(cell / SIZE) / region.size }
        let label = -1, nearest = 1000
        for (const cell of region.cells) {
            const away = Math.abs(cell % SIZE - middle[0]) + Math.abs(Math.floor(cell / SIZE) - middle[1]) + (taken.indexOf(cell) < 0 ? 0 : 100)
            if (board.building[cell] === null && away < nearest) { label = cell; nearest = away }
        }
        if (label >= 0) taken.push(label)
        return { kind: region.kind, size: region.size, open: region.open, key: region.key, cells: region.cells, influence: influence, leaders: leadersOf(influence), label: label }
    })
}

// ---- Places and routes ----

export const NO_PLACE = -2, NEUTRAL = -1

// Who owns a place: seat, NEUTRAL or NO_PLACE. water asks for places on waters.
// A building that is not a place for this kind leaves the landmark neutral.
export function placeOwner(board, cell, water) {
    const kind = board.building[cell]
    if (kind !== null) {
        const building = kindOf(kind)
        if (water ? building.water : building.place) return board.owner[cell]
    }
    const landmark = tileAt(board, cell).landmark
    if (landmark !== null && LANDMARKS[landmark].place && (!water || LANDMARKS[landmark].water)) return NEUTRAL
    return NO_PLACE
}

const queue = [], cameFrom = [], distance = []

// Places that can be reached from a cell with no place in between, with the shortest length:
// [{ cell, length }], length counts both ends. pathTo returns the path directly afterwards.
export function reachable(board, from, water) {
    const masks = water ? WATERS : ROADS, found = []
    let head = 0, tail = 0
    stamp++
    queue[tail++] = from
    cellMark[from] = stamp
    cameFrom[from] = -1
    distance[from] = 1
    while (head < tail) {
        const cell = queue[head++], mask = masks[board.variant[cell]]
        for (let d = 0; d < 4; d++) {
            if (!(mask & 1 << d)) continue
            const near = NEAR[cell * 4 + d]
            if (near < 0 || board.variant[near] < 0 || cellMark[near] === stamp) continue
            cellMark[near] = stamp
            cameFrom[near] = cell
            distance[near] = distance[cell] + 1
            if (placeOwner(board, near, water) !== NO_PLACE) found.push({ cell: near, length: distance[near] })
            else queue[tail++] = near
        }
    }
    return found
}

function pathTo(cell) {
    const path = []
    for (let at = cell; at >= 0; at = cameFrom[at]) path.push(at)
    return path.reverse()
}

function isSettled(settled, kind, a, b, player) {
    for (let i = 0; i < settled.length; i++) {
        const route = settled[i]
        if (route.a === a && route.b === b && route.kind === kind && route.players.indexOf(player) >= 0) return true
    }
    return false
}

// points of a route by its length in tiles
export function routeValue(length) { return BALANCE.routePoints[Math.min(length, BALANCE.routePoints.length - 1)] }

// Surcharges that do not depend on the map. routeBoost(state) in engine.mjs fills them in.
//   event   points per route and player
//   long    { from, points } for long routes, or null
//   roads, waters   points per seat for own routes of the kind
export const NO_BOOST = { event: 0, long: null, roads: [], waters: [] }

// What a connection brings to whom, empty if all involved have already been scored.
// Surcharges are only added after halving. extras names them individually: [{ from, points }]
function routeGains(board, kind, a, b, length, settled, boost) {
    const water = kind === "wasser", first = placeOwner(board, a, water), second = placeOwner(board, b, water)
    const base = routeValue(length), shared = first !== second, gains = []
    for (const player of shared ? [first, second] : [first]) {
        if (player < 0 || isSettled(settled, kind, a, b, player)) continue
        const extras = []
        let bonus = 0
        const add = (from, points) => { if (points) { extras.push({ from: from, points: points }); bonus += points } }
        add("kloster", ((tileAt(board, a).landmark === "kloster" ? 1 : 0) + (tileAt(board, b).landmark === "kloster" ? 1 : 0)) * BALANCE.routeAbbey)
        add("stadt", ((board.building[a] === "stadt" && first === player ? 1 : 0) + (board.building[b] === "stadt" && second === player ? 1 : 0)) * BALANCE.routeCity)
        add("werk", (water ? boost.waters : boost.roads)[player])
        add("laenge", boost.long && length >= boost.long.from ? boost.long.points : 0)
        add("ereignis", boost.event)
        gains.push({ player: player, points: (shared ? Math.ceil(base / 2) : base) + bonus, bonus: bonus, extras: extras })
    }
    return gains
}

// New routes through a just-placed tile or a just-built building on this cell:
// [{ kind: "strasse" | "wasser", a, b, length, shared, path: [cell], gains: [{ player, points, bonus, extras }] }], a < b
// path leads from a to b. settled are the routes already scored.
export function freshRoutes(board, cell, settled, boost) {
    const routes = []
    for (const kind of ["strasse", "wasser"]) {
        const water = kind === "wasser"
        if (!(water ? WATERS : ROADS)[board.variant[cell]]) continue
        const starts = placeOwner(board, cell, water) !== NO_PLACE ? [cell] : reachable(board, cell, water).map(end => end.cell)
        for (const start of starts) {
            for (const end of reachable(board, start, water)) {
                if (starts.length > 1 && end.cell < start) continue      // counts from the other end
                const a = Math.min(start, end.cell), b = Math.max(start, end.cell)
                const gains = routeGains(board, kind, a, b, end.length, settled, boost)
                if (!gains.length) continue
                const path = pathTo(end.cell)
                routes.push({ kind: kind, a: a, b: b, length: end.length, shared: placeOwner(board, a, water) !== placeOwner(board, b, water), path: a === start ? path : path.reverse(), gains: gains })
            }
        }
    }
    return routes
}

// Whether a scored route really lies on the map: every cell borders the next one with this kind of path.
export function isPath(board, kind, path) {
    const masks = kind === "wasser" ? WATERS : ROADS
    return path.every((cell, at) => {
        if (board.variant[cell] < 0) return false
        if (at === 0) return true
        for (let d = 0; d < 4; d++) if (NEAR[path[at - 1] * 4 + d] === cell) return (masks[board.variant[path[at - 1]]] & 1 << d) !== 0 && (masks[board.variant[cell]] & 1 << (d + 2) % 4) !== 0
        return false
    })
}

// Cells of a scored route from a to b as [{ x, y }]. The path is the one at the moment of scoring, later detours change nothing.
export function routePath(route) { return route.path.map(pointOf) }

// connected roads or waters across all places: [[cell, …], …]
export function networks(board, water) {
    const masks = water ? WATERS : ROADS, found = [], seen = []
    for (let i = 0; i < board.cells.length; i++) {
        const first = board.cells[i]
        if (!masks[board.variant[first]] || seen[first]) continue
        const net = [first]
        seen[first] = true
        for (let n = 0; n < net.length; n++) for (let d = 0; d < 4; d++) {
            const near = NEAR[net[n] * 4 + d]
            if (!(masks[board.variant[net[n]]] & 1 << d) || near < 0 || board.variant[near] < 0 || seen[near]) continue
            seen[near] = true
            net.push(near)
        }
        found.push(net)
    }
    return found
}
