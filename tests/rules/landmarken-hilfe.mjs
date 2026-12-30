// Helpers for the LANDMARKS rules tests: set up games and let simple players play them to the end.
import { apply, bankRate, buildOptions, newGame, placements, storeLimitOf, tradePlan, whyNotHold, whyNotSwap } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { createRandom } from '../../modules/ch.paperhub.landmarken/rules/deck.mjs'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { LANDMARKS, RESOURCES, TILES } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'

export const SCENARIO_IDS = ['koenigreich', 'fluss', 'alpen', 'kueste', 'inseln', 'salz', 'forst']
export const LENGTH_IDS = ['kurz', 'mittel', 'lang']
const COAT_IDS = ['hirsch', 'fisch', 'sonne', 'turm']
const CHARACTER_IDS = ['kunigunde', 'jakob', 'adelheid', 'konrad']
const NAMES = ['Anna', 'Beat', 'Cora', 'Dario']

// options: scenario, length, players (count), events, works, gifts, chapter, day, characters (per seat)
export function start(seed, options = {}) {
    const characters = options.characters || CHARACTER_IDS
    const players = NAMES.slice(0, options.players || 2).map((name, seat) => ({ name, coat: COAT_IDS[seat], kind: seat ? 'computer' : 'mensch', character: characters[seat], level: seat ? 'meister' : null }))
    return newGame({
        scenario: options.scenario || 'koenigreich', length: options.length || 'kurz', events: options.events !== false, works: !!options.works, gifts: !!options.gifts,
        chapter: options.chapter, day: options.day, players
    }, seed)
}

export function must(state, action) {
    const answer = apply(state, action)
    if (!answer.ok) throw new Error(JSON.stringify(action) + ': ' + answer.error)
    return answer.state
}

export function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) }
    return value
}

export const numberOf = id => TILES.findIndex(tile => tile.id === id)

// Map with specific tiles instead of the start map: [id, x, y, rotation, building, owner]
export function withTiles(state, list) {
    return { ...state, tiles: list.map(([id, x, y, rot, kind, owner]) => ({ x, y, tile: numberOf(id), rot, by: -1, turn: -1, building: kind ? { kind, owner, turn: -1 } : null })) }
}

// Places a specific tile as if it were in the display
export function layTile(state, id, x, y, rot) { return apply({ ...state, display: [numberOf(id), state.display[1], state.display[2]] }, { type: 'legen', slot: 0, x, y, rot }) }

// Next action of a player who acts at random but always legally
export function randomAction(state, random) {
    const pick = list => list[random.below(list.length)], player = state.players[state.current]
    if (random.below(8) === 0) {
        const rich = player.goods.findIndex((amount, i) => amount >= bankRate(state, RESOURCES[i])), take = random.below(4)
        if (rich >= 0 && take !== rich && player.goods[take] < storeLimitOf(state, state.current)) return { type: 'tauschen', give: RESOURCES[rich], take: RESOURCES[take] }
    }
    if (state.phase === 'legen') {
        if (!whyNotHold(state) && random.below(4) === 0) return { type: 'merken', slot: random.below(3) }
        if (!whyNotSwap(state) && random.below(6) === 0) return { type: 'auslage' }
        const slots = [0, 1, 2, 'merk'].map(slot => ({ slot, spots: placements(state, slot) })).filter(entry => entry.spots.length)
        const { slot, spots } = pick(slots), spot = pick(spots)
        return { type: 'legen', slot, rot: pick(spot.rots), x: spot.x, y: spot.y }
    }
    const options = buildOptions(state).filter(option => !option.reason), ready = options.filter(option => option.affordable), near = options.filter(option => option.trade)
    // Masterpieces take priority, otherwise they would almost never occur in random play.
    const works = ready.filter(option => option.work)
    if (ready.length && random.below(4)) { const { building, x, y } = pick(works.length ? works : ready); return { type: 'bauen', building, x, y } }
    if (near.length && random.below(3) === 0) return tradePlan(state, pick(near).cost).actions[0]
    return { type: 'ende' }
}

// Plays to the end. seen(before, action, answer) sees every step.
export function playOut(state, seed, seen) {
    const random = createRandom(seed)
    for (let steps = 0; state.phase !== 'ende'; steps++) {
        if (steps > 2000) throw new Error('Die Partie findet kein Ende')
        const action = randomAction(state, random), answer = apply(state, action)
        if (!answer.ok) throw new Error(JSON.stringify(action) + ': ' + answer.error)
        if (seen) seen(state, action, answer)
        state = answer.state
    }
    return state
}

// ---- Independent model of the map: strings and sets instead of tables ----

export const turned = (tile, rot) => [0, 1, 2, 3].map(side => tile.edges.split('').map((letter, at) => [letter, (at + rot) % 4]).find(pair => pair[1] === side)[0])
export const at = (x, y) => x + ',' + y
export const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]]
export const gridOf = tiles => new Map(tiles.map(entry => [at(entry.x, entry.y), { ...entry, edges: turned(TILES[entry.tile], entry.rot), split: TILES[entry.tile].split }]))

export function modelFits(grid, x, y, edges) {
    if (grid.has(at(x, y))) return false
    const near = STEPS.map(([dx, dy], side) => [grid.get(at(x + dx, y + dy)), side]).filter(pair => pair[0])
    return near.length > 0 && near.every(([other, side]) => other.edges[(side + 2) % 4] === edges[side])
}

// Merges sides until nothing changes any more
export function modelRegions(grid) {
    const label = new Map()
    for (const [key, entry] of grid) entry.edges.forEach((letter, side) => { if (letter === 'F' || letter === 'B') label.set(key + '/' + side, key + '/' + side) })
    const pairs = []
    for (const [key, entry] of grid) {
        for (let side = 0; side < 4; side++) {
            const letter = entry.edges[side]
            if (letter !== 'F' && letter !== 'B') continue
            for (let other = side + 1; other < 4; other++) if (entry.edges[other] === letter && !entry.split.includes(letter)) pairs.push([key + '/' + side, key + '/' + other])
            const near = at(entry.x + STEPS[side][0], entry.y + STEPS[side][1])
            if (grid.has(near)) pairs.push([key + '/' + side, near + '/' + (side + 2) % 4])
        }
    }
    for (let changed = true; changed;) {
        changed = false
        for (const [a, b] of pairs) if (label.get(a) !== label.get(b)) {
            const least = label.get(a) < label.get(b) ? label.get(a) : label.get(b)
            label.set(a, least); label.set(b, least); changed = true
        }
    }
    const groups = new Map()
    for (const [node, name] of label) groups.set(name, (groups.get(name) || []).concat(node))
    return [...groups.values()].map(nodes => {
        const cells = [...new Set(nodes.map(node => node.split('/')[0]))]
        const open = nodes.filter(node => {
            const [key, side] = node.split('/'), entry = grid.get(key), x = entry.x + STEPS[side][0], y = entry.y + STEPS[side][1]
            return x >= 0 && y >= 0 && x < 15 && y < 15 && !grid.has(at(x, y))
        }).length
        const [key, side] = nodes[0].split('/')
        return { kind: grid.get(key).edges[side], cells, open, nodes }        // nodes: "space/side", because a space can belong to two regions
    })
}

export function modelInfluence(grid, region, count) {
    const sums = new Array(count).fill(0)
    for (const entry of grid.values()) {
        if (!entry.building) continue
        const { kind, owner } = entry.building
        const touches = region.cells.some(key => {
            const [x, y] = key.split(',').map(Number), far = Math.max(Math.abs(x - entry.x), Math.abs(y - entry.y))
            return ['burg', 'bergfeste'].includes(kind) ? far <= 1 : far === 0
        })
        if (touches) sums[owner] += BALANCE.buildings[kind].influence
    }
    return sums
}

export function modelPlace(entry, water) {
    const kind = entry.building && entry.building.kind, landmark = TILES[entry.tile].landmark
    if (kind === 'hafen' || (water ? kind === 'leuchtturm' : ['dorf', 'stadt', 'handelsposten', 'dom', 'messe'].includes(kind))) return entry.building.owner
    if (landmark && LANDMARKS[landmark].place && (!water || LANDMARKS[landmark].water)) return 'neutral'
    return null
}

// All connected pairs of settlements: only spaces without a settlement may lie between a and b.
export function modelRoutes(grid) {
    const found = []
    for (const [kind, letters] of [['strasse', 'S'], ['wasser', 'RM']]) {
        const water = kind === 'wasser', places = [...grid.values()].filter(entry => modelPlace(entry, water) !== null && entry.edges.some(edge => letters.includes(edge)))
        for (const a of places) for (const b of places) {
            if (a.y * 15 + a.x >= b.y * 15 + b.x) continue
            let wave = [a], length = 1
            const seen = new Set([at(a.x, a.y)])
            while (wave.length && !seen.has(at(b.x, b.y))) {
                length++
                const next = []
                for (const cell of wave) cell.edges.forEach((edge, side) => {
                    const near = grid.get(at(cell.x + STEPS[side][0], cell.y + STEPS[side][1]))
                    if (!letters.includes(edge) || !near || seen.has(at(near.x, near.y))) return
                    if (near !== b && modelPlace(near, water) !== null) return
                    seen.add(at(near.x, near.y))
                    next.push(near)
                })
                wave = next
            }
            if (seen.has(at(b.x, b.y))) found.push({ kind, a: a.y * 15 + a.x, b: b.y * 15 + b.x, length, owners: [...new Set([modelPlace(a, water), modelPlace(b, water)])].filter(owner => owner !== 'neutral') })
        }
    }
    return found
}

// A player's points for a pair from modelRoutes. state provides event and landscape.
export function modelRoutePoints(grid, state, route, owner) {
    const ends = [route.a, route.b].map(cell => grid.get(at(cell % 15, Math.floor(cell / 15)))), water = route.kind === 'wasser', table = BALANCE.routePoints
    let points = table[Math.min(route.length, table.length - 1)]
    if (modelPlace(ends[0], water) !== modelPlace(ends[1], water)) points = Math.ceil(points / 2)
    for (const entry of ends) {
        if (TILES[entry.tile].landmark === 'kloster') points += BALANCE.routeAbbey
        if (entry.building && entry.building.kind === 'stadt' && entry.building.owner === owner) points += BALANCE.routeCity
    }
    const owns = kind => [...grid.values()].some(entry => entry.building && entry.building.kind === kind && entry.building.owner === owner)
    if (owns('messe')) points += BALANCE.buildings.messe.perRoute
    if (water && owns('leuchtturm')) points += BALANCE.buildings.leuchtturm.perRoute
    if (state.event === 'handel') points += BALANCE.events.handel.route
    if (state.setup.scenario === 'salz' && route.length >= BALANCE.scenarios.salz.route.from) points += BALANCE.scenarios.salz.route.points
    return points
}

// [{ player, points }] for a region from modelRegions
export function modelAreaGains(grid, region, count) {
    const influence = modelInfluence(grid, region, count), most = Math.max(...influence)
    if (region.cells.length < BALANCE.areaMinimum || most === 0) return []
    const leaders = influence.map((_, seat) => seat).filter(seat => influence[seat] === most)
    let points = Math.min(BALANCE.areaCap, region.cells.length * BALANCE.areaPoints)
    if (region.open) points = Math.floor(points / 2)
    if (leaders.length > 1) points = Math.ceil(points / 2)
    return leaders.map(player => ({ player, points }))
}
export const modelClose = (state, region) => state.setup.scenario === 'forst' && region.kind === 'F' ? BALANCE.scenarios.forst.close.F : BALANCE.areaClose
