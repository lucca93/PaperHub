// LANDMARKS: placing, regions and routes compared with an independent, simple model.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TILES, edgeAt, plainRotation } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import * as Board from '../../modules/ch.paperhub.landmarken/rules/board.mjs'
import { apply, placements } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import {
    SCENARIO_IDS, at, freeze, gridOf, modelAreaGains, modelClose, modelFits, modelInfluence, modelRegions, modelRoutePoints, modelRoutes, must, numberOf, playOut, start, turned, withTiles
} from './landmarken-hilfe.mjs'

const area = size => Math.min(BALANCE.areaCap, size * BALANCE.areaPoints)
const value = length => BALANCE.routePoints[Math.min(length, BALANCE.routePoints.length - 1)], half = length => Math.ceil(value(length) / 2)

// ---- Tests ----

test('Drehung und Anschlüsse aller Plättchen', () => {
    assert.equal(TILES.length, 86)
    for (const tile of TILES) for (let rot = 0; rot < 4; rot++) {
        const edges = turned(tile, rot)
        for (let side = 0; side < 4; side++) assert.equal(edgeAt(tile, rot, side), edges[side], tile.id)
        assert.deepEqual(turned(tile, plainRotation(tile, rot)), edges)
    }
})

test('Anlegen stimmt auf jedem Feld mit dem Modell überein', () => {
    let checked = 0
    SCENARIO_IDS.forEach((scenario, n) => playOut(start(31 + n, { scenario, length: 'mittel', players: 3 }), n, state => {
        if (state.phase !== 'legen' || state.turn % 5 !== 2) return
        const grid = gridOf(state.tiles)
        for (const slot of [0, 1, 2]) {
            const tile = TILES[state.display[slot]], expected = []
            for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
                const rots = [0, 1, 2, 3].filter(rot => plainRotation(tile, rot) === rot && modelFits(grid, x, y, turned(tile, rot)))
                if (rots.length) expected.push({ x, y, rots })
                checked += 4
            }
            assert.deepEqual(placements(state, slot), expected)
        }
    }))
    assert.ok(checked > 50000, String(checked))
})

test('Gebiete und Einfluss stimmen mit dem Modell überein', () => {
    let regions = 0, closed = 0
    SCENARIO_IDS.forEach((scenario, n) => {
        for (let seed = 1; seed <= 4; seed++) {
            const state = playOut(start(seed * 7 + n, { scenario, length: 'mittel', players: 3, works: true }), seed)
            const grid = gridOf(state.tiles), board = Board.createBoard(state.tiles)
            const plain = list => list.map(region => JSON.stringify([region.kind, region.open, region.cells.slice().sort(), region.influence])).sort()
            const own = Board.allRegions(board).map(region => ({ ...region, influence: Board.influenceOf(board, region, 3), cells: region.cells.map(cell => cell % 15 + ',' + Math.floor(cell / 15)) }))
            assert.deepEqual(plain(own), plain(modelRegions(grid).map(region => ({ ...region, influence: modelInfluence(grid, region, 3) }))))
            regions += own.length
            closed += own.filter(region => region.open === 0).length
        }
    })
    assert.ok(regions > 100 && closed > 5, regions + ' Gebiete, ' + closed + ' abgeschlossen')
})

test('Jede Wertung von Routen und Gebieten stimmt mit dem Modell überein', () => {
    let routes = 0, areas = 0
    SCENARIO_IDS.forEach((scenario, n) => {
        for (let seed = 1; seed <= 6; seed++) {
            const paid = new Set()
            playOut(start(seed * 13 + n, { scenario, length: 'mittel', players: 3, works: true }), seed + 50, (before, action, answer) => {
                if (action.type !== 'legen' && action.type !== 'bauen') return
                const grid = gridOf(answer.state.tiles), expected = []
                for (const route of modelRoutes(grid)) for (const owner of route.owners) {
                    const key = [route.kind, route.a, route.b, owner].join()
                    if (paid.has(key)) continue
                    paid.add(key)
                    expected.push([key, route.length, modelRoutePoints(grid, before, route, owner)].join())
                }
                const fresh = answer.state.routes.slice(before.routes.length)
                assert.deepEqual(fresh.flatMap(route => route.players.map((owner, i) => [route.kind, route.a, route.b, owner, route.length, route.points[i]].join())).sort(), expected.sort())
                routes += fresh.length

                const settled = [], closing = []
                if (action.type === 'legen') for (const region of modelRegions(grid)) {
                    if (region.open || region.cells.length < BALANCE.areaMinimum || !region.cells.includes(at(action.x, action.y))) continue
                    const gains = modelAreaGains(grid, region, 3)
                    closing.push(modelClose(before, region))
                    if (gains.length) settled.push(JSON.stringify([region.kind, region.cells.length, gains.map(gain => gain.player), gains.map(gain => gain.points)]))
                }
                assert.deepEqual(answer.items.filter(item => item.kind === 'schliessen').map(item => item.points).sort(), closing.sort())
                const closed = answer.state.areas.slice(before.areas.length)
                assert.deepEqual(closed.map(area => JSON.stringify([area.kind, area.size, area.players, area.points])).sort(), settled.sort())
                areas += closed.length
            })
        }
    })
    assert.ok(routes > 60 && areas > 3, routes + ' Routen, ' + areas + ' Gebiete')
})

test('Probelegen lässt die Karte unverändert', () => {
    const state = playOut(start(3, { scenario: 'alpen' }), 3), board = Board.createBoard(state.tiles), before = JSON.stringify(board)
    for (const spot of Board.placementsOf(board, numberOf('bergwald'), Board.frontier(board))) for (const rot of spot.rots) {
        Board.put(board, spot.cell, numberOf('bergwald'), rot)
        Board.freshRoutes(board, spot.cell, [], Board.NO_BOOST)
        Board.regionsAt(board, spot.cell)
        Board.setBuilding(board, spot.cell, 'burg', 0)
        Board.setBuilding(board, spot.cell, null, -1)
        Board.take(board, spot.cell)
    }
    assert.equal(JSON.stringify(board), before)
})

// ---- Individual rules on small maps ----

function table(tiles, display, change = {}) {
    const state = withTiles(start(1, { events: false, players: change.seats || 2 }), tiles)
    state.players = state.players.map(player => ({ ...player, goods: [5, 5, 5, 5] }))
    state.display = display.map(numberOf)
    return freeze(Object.assign(state, change))
}
const lay = (x, y, rot, slot = 0) => ({ type: 'legen', slot, x, y, rot })
const gained = (answer, kind) => { assert.ok(answer.ok, answer.error); return answer.items.filter(item => item.kind === kind).map(item => [item.player, item.points || 0]) }
const ROAD = ['landstrasse', 'landstrasse', 'landstrasse']

test('Verbotene Felder', () => {
    const state = table([['waldrand', 0, 0, 0]], ['kornfeld', 'tiefwald', 'landstrasse'])
    assert.equal(apply(state, lay(0, 0, 0)).error, 'Hier liegt schon ein Plättchen.')
    assert.equal(apply(state, lay(1, 1, 0)).error, 'Das Plättchen muss an ein anderes grenzen.')
    assert.equal(apply(state, lay(1, 0, 0, 1)).error, 'Die Seiten passen hier nicht zusammen.')
    for (const wrong of [-1, 15, 1.5, NaN, null, '1', undefined]) assert.equal(apply(state, lay(wrong, 0, 0)).ok, false)
    for (const wrong of [-1, 4, 0.5, null, '0']) assert.equal(apply(state, lay(1, 0, wrong)).ok, false)
    assert.ok(apply(state, lay(1, 0, 0)).ok)
    assert.ok(apply(state, lay(1, 0, 0, 2)).ok)
    assert.equal(must(state, lay(1, 0, 2, 2)).tiles[1].rot, 0, 'gespeichert wird die einfachste Drehung')
})

test('Kartenrand schliesst ein Gebiet', () => {
    // Three tiles at the top edge: the forest side facing north points off the map.
    const state = table([['waldecke', 5, 0, 0, 'saegewerk', 1], ['kornfeld', 5, 1, 0]], ['waldbucht', 'waldecke', 'waldecke'])
    const middle = must(state, lay(6, 0, 3))
    assert.equal(middle.areas.length, 0)
    const answer = apply(freeze({ ...middle, phase: 'legen', placed: null, current: 0 }), lay(7, 0, 3, 1))
    assert.deepEqual(gained(answer, 'gebiet'), [[1, area(3)]])
    assert.deepEqual(answer.state.areas.map(area => [area.size, area.open]), [[3, false]])
    assert.equal(answer.items.find(item => item.kind === 'gebiet').text, 'Der grösste Einfluss im geschlossenen Wald aus 3 Plättchen bringt ' + area(3) + ' Punkte.')
    assert.deepEqual(gained(answer, 'schliessen'), [[0, BALANCE.areaClose]], 'wer schliesst, erhält auch für fremde Gebiete Punkte')
})

test('Getrennte Teile eines Plättchens bilden zwei Gebiete', () => {
    const count = id => Board.regionsAt(Board.createBoard([{ x: 7, y: 7, tile: numberOf(id), rot: 1, building: null }]), 7 * 15 + 7).length
    assert.equal(count('waldzungen'), 2)
    assert.equal(count('waldstreifen'), 1)
    assert.equal(count('passstrasse'), 2)
    assert.equal(count('bergwald'), 2)
    assert.equal(count('kornfeld'), 0)
    // If both parts are connected on the outside, the tile counts once in the shared region.
    const ring = [['waldecke', 4, 4, 0], ['waldzungen', 5, 4, 1], ['waldecke', 6, 4, 3], ['waldstreifen', 6, 3, 0], ['waldecke', 6, 2, 2], ['waldstreifen', 5, 2, 1], ['waldecke', 4, 2, 1], ['waldstreifen', 4, 3, 0]]
        .map(([id, x, y, rot]) => ({ x, y, tile: numberOf(id), rot, building: null }))
    assert.deepEqual(Board.allRegions(Board.createBoard(ring)).map(region => [region.size, region.open]), [[8, 0]])
})

test('Gebiet: Gleichstand teilt, Burg wirkt vom Nachbarfeld', () => {
    const forest = (left, right) => [['waldrand', 5, 7, 1, left[0], left[1]], ['waldrand', 7, 7, 3, right[0], right[1]]]
    const close = tiles => gained(apply(table(tiles, ['waldstreifen', 'kornfeld', 'kornfeld']), lay(6, 7, 1)), 'gebiet')
    assert.deepEqual(close(forest(['saegewerk', 0], ['hof', 1])), [[0, Math.ceil(area(3) / 2)], [1, Math.ceil(area(3) / 2)]])
    assert.deepEqual(close(forest(['saegewerk', 0], [null])), [[0, area(3)]])
    assert.deepEqual(close(forest(['stadt', 1], ['saegewerk', 0])), [[1, area(3)]])
    assert.deepEqual(close([...forest(['stadt', 1], [null]), ['kornfeld', 5, 8, 0], ['kornfeld', 6, 8, 0, 'burg', 0]]), [[0, area(3)]], 'Burg 3 gegen Stadt 2')
    assert.deepEqual(close([...forest(['saegewerk', 1], [null]), ['kornfeld', 5, 8, 0], ['kornfeld', 5, 9, 0, 'burg', 0]]), [[1, area(3)]], 'zwei Felder entfernt zählt nicht')
    const empty = apply(table(forest([null], [null]), ['waldstreifen', 'kornfeld', 'kornfeld']), lay(6, 7, 1))
    assert.deepEqual(gained(empty, 'gebiet'), [[0, 0]])
    assert.deepEqual(gained(empty, 'schliessen'), [[0, BALANCE.areaClose]])
    assert.equal(empty.state.areas.length, 0, 'zählt vielleicht noch am Ende')
})

test('Zwei Plättchen sind noch kein Gebiet', () => {
    const answer = apply(table([['waldrand', 5, 7, 1, 'saegewerk', 0]], ['waldrand', 'kornfeld', 'kornfeld']), lay(6, 7, 3))
    assert.deepEqual(gained(answer, 'gebiet'), [])
    assert.deepEqual(gained(answer, 'anschluss'), [[0, 1]])
})

const road = (x, kind, owner, id = 'landstrasse') => [id, x, 7, 1, kind, owner]

test('Route: eigene Enden voll, sonst je die Hälfte aufgerundet, dazu 1 Gold', () => {
    const connect = tiles => apply(table(tiles, ROAD), lay(6, 7, 1))
    const own = connect([road(5, 'handelsposten', 0), road(7, 'handelsposten', 0)])
    assert.deepEqual(gained(own, 'route'), [[0, value(3)]])
    assert.deepEqual(own.items.find(item => item.kind === 'route').goods, [0, 0, 0, 1])
    assert.equal(own.items.find(item => item.kind === 'route').text, 'Die Handelsroute Handelsposten–Handelsposten über 3 Plättchen bringt 2 Punkte und 1 Gold.')
    assert.deepEqual(gained(connect([road(5, 'handelsposten', 0), road(7, 'dorf', 1)]), 'route'), [[0, half(3)], [1, half(3)]])
    assert.deepEqual(gained(connect([road(5, 'handelsposten', 1), road(7, null, 0, 'strassenmarkt')]), 'route'), [[1, half(3)]], 'auch im Zug einer anderen Person')
    assert.deepEqual(gained(connect([road(5, null, 0, 'strassenmarkt'), road(7, null, 0, 'strassenmarkt')]), 'route'), [], 'zwei neutrale Orte')
    assert.deepEqual(gained(connect([road(5, 'hof', 0), road(7, 'handelsposten', 0)]), 'route'), [], 'ein Hof ist kein Ort')
})

test('Route: dritter Ort dazwischen trennt das Paar', () => {
    const answer = apply(table([road(4, 'handelsposten', 0), road(5), road(7), road(8, 'handelsposten', 0)], ['strassenmarkt', 'landstrasse', 'landstrasse']), lay(6, 7, 1))
    assert.deepEqual(gained(answer, 'route'), [[0, half(3)], [0, half(3)]])
    assert.ok(!answer.state.routes.some(route => route.a === 7 * 15 + 4 && route.b === 7 * 15 + 8))
})

test('Route: späteres Gebäude am neutralen Ort, nie zweimal dieselbe Person', () => {
    const joined = must(table([road(5, 'handelsposten', 0), road(7, null, 0, 'strassenmarkt')], ROAD), lay(6, 7, 1))
    const build = { type: 'bauen', building: 'handelsposten', x: 7, y: 7 }
    assert.deepEqual(gained(apply(joined, build), 'route'), [], 'das Paar ist schon bezahlt')
    const other = apply(freeze({ ...joined, current: 1 }), build)
    assert.deepEqual(gained(other, 'route'), [[1, half(3)]], 'nur die neue Besitzerin')
    assert.deepEqual(other.state.routes.map(route => route.players), [[0], [1]])
    // A building without the settlement property leaves the market neutral.
    const farm = must(freeze({ ...joined, current: 1 }), { type: 'bauen', building: 'hof', x: 7, y: 7 })
    assert.equal(Board.placeOwner(Board.createBoard(farm.tiles), 7 * 15 + 7, false), Board.NEUTRAL)
})

test('Route: Kloster, Stadt, Höchstlänge und Handelsboom', () => {
    const connect = (tiles, change) => gained(apply(table(tiles, ROAD, change), lay(6, 7, 1)), 'route')
    assert.deepEqual(connect([road(5, 'dorf', 0), ['klosterweg', 7, 7, 3]]), [[0, half(3) + 2]])
    assert.deepEqual(connect([road(5, 'stadt', 0), road(7, 'dorf', 0)]), [[0, value(3) + 1]])
    assert.deepEqual(connect([road(5, 'stadt', 0), road(7, 'stadt', 0)]), [[0, value(3) + 2]])
    assert.deepEqual(connect([road(5, 'stadt', 0), road(7, 'dorf', 1)]), [[0, half(3) + 1], [1, half(3)]])
    assert.deepEqual(connect([road(5, 'dorf', 0), road(7, 'dorf', 0)], { event: 'handel' }), [[0, value(3) + BALANCE.events.handel.route]])
    const long = [road(1, 'dorf', 0), road(2), road(3), road(4), road(5), road(7), road(8), road(9, 'dorf', 0)]
    const answer = apply(table(long, ROAD), lay(6, 7, 1))
    assert.deepEqual(gained(answer, 'route'), [[0, value(6)]], 'über 6 Plättchen zählt eine Route nicht mehr')
    assert.equal(answer.state.routes[0].length, 9)
    assert.deepEqual(BALANCE.routePoints.map((_, length) => Board.routeValue(length)), BALANCE.routePoints)
})

test('Wasserrouten über Fluss und See, getrennt von Strassen', () => {
    const sea = [['flusslauf', 5, 7, 1, 'hafen', 0], ['ankerbucht', 7, 7, 2]]
    const answer = apply(table(sea, ['muendung', 'kornfeld', 'kornfeld']), lay(6, 7, 1))
    assert.deepEqual(gained(answer, 'route'), [[0, half(3)]])
    assert.equal(answer.items.find(item => item.kind === 'route').text, 'Die geteilte Wasserroute Hafen–Anlegestelle über 3 Plättchen bringt 1 Punkt und 1 Gold.')
    // A village on the landing stage is a settlement for roads; on the water the jetty stays neutral.
    const board = Board.createBoard(table([['faehrstelle', 7, 7, 0, 'dorf', 1]], ROAD).tiles)
    assert.equal(Board.placeOwner(board, 7 * 15 + 7, false), 1)
    assert.equal(Board.placeOwner(board, 7 * 15 + 7, true), Board.NEUTRAL)
    // The same pair counts once on road and once on water.
    const loop = [['flussweg', 5, 5, 0, 'hafen', 0], ['strassenkurve', 5, 6, 0], ['strassenkurve', 6, 6, 3]]
    const laid = must(table(loop, ['flussweg', 'kornfeld', 'kornfeld']), lay(6, 5, 3))
    const twice = apply(laid, { type: 'bauen', building: 'hafen', x: 6, y: 5 })
    assert.deepEqual(gained(twice, 'route'), [[0, value(4)], [0, value(2)]])
    assert.deepEqual(twice.state.routes.map(route => [route.kind, route.length]), [['strasse', 4], ['wasser', 2]])
})

test('Route: Der Weg bleibt der bei der Wertung, auch wenn später ein kürzerer dazukommt', () => {
    // Trading post - curve to the south - trading post, then the straight connection
    const long = [['gabelung', 5, 7, 1, 'handelsposten', 0], ['strassenkurve', 5, 8, 0], ['landstrasse', 6, 8, 1], ['gabelung', 7, 7, 1, 'handelsposten', 0]]
    const state = table(long, ['strassenkurve', 'landstrasse', 'landstrasse'])
    const first = must(state, lay(7, 8, 3)), route = first.routes[0]
    assert.deepEqual([route.length, Board.routePath(route)], [5, [[5, 7], [5, 8], [6, 8], [7, 8], [7, 7]].map(([x, y]) => ({ x, y }))])
    const later = must(freeze({ ...first, phase: 'legen', placed: null }), lay(6, 7, 1, 1))
    assert.equal(later.routes.length, 1, 'dasselbe Paar zählt nicht nochmals')
    assert.deepEqual(Board.routePath(later.routes[0]), Board.routePath(route))
    const board = Board.createBoard(later.tiles)
    assert.ok(Board.isPath(board, 'strasse', route.path))
    assert.ok(!Board.isPath(board, 'wasser', route.path) && !Board.isPath(board, 'strasse', [route.path[0], route.path[2]]))
    // Every stored route really lies on the map and has the scored length.
    SCENARIO_IDS.forEach((scenario, n) => {
        const end = playOut(start(n + 60, { scenario, length: 'mittel', players: 3 }), n), last = Board.createBoard(end.tiles)
        for (const one of end.routes) assert.ok(one.path.length === one.length && one.path[0] === one.a && one.path[one.length - 1] === one.b && Board.isPath(last, one.kind, one.path))
    })
})

test('Kennzahlen der Gebiete für die Übersicht', () => {
    const board = Board.createBoard(table([['waldrand', 5, 7, 1, 'saegewerk', 0], ['waldstreifen', 6, 7, 1], ['waldrand', 7, 7, 3, 'stadt', 1], ['huegel', 7, 8, 2, 'burg', 0]], ROAD).tiles)
    const facts = Board.regionFacts(board, 2).map(({ kind, size, open, influence, leaders, label }) => ({ kind, size, open, influence, leaders, label }))
    const castle = BALANCE.buildings.burg.influence
    assert.deepEqual(facts, [
        { kind: 'F', size: 3, open: 0, influence: [1 + castle, 2], leaders: [0], label: 7 * 15 + 6 },
        { kind: 'B', size: 1, open: 1, influence: [castle, 0], leaders: [0], label: -1 }
    ])
    playOut(start(8, { scenario: 'forst', length: 'mittel', players: 4 }), 8, (before, action, answer) => {
        if (action.type !== 'ende') return
        const map = Board.createBoard(answer.state.tiles)
        for (const region of Board.regionFacts(map, 4)) {
            const free = region.cells.filter(cell => map.building[cell] === null)
            assert.ok(free.length ? free.includes(region.label) : region.label === -1)
        }
    })
})

test('Bauplätze: acht Felder darum, mit weiterer Reichweite dazu vier in gerader Linie', () => {
    assert.equal(Board.buildCells(7 * 15 + 7, 1).length, 9)
    assert.deepEqual(Board.buildCells(7 * 15 + 7, 2).slice(9).map(Board.pointOf), [{ x: 7, y: 5 }, { x: 9, y: 7 }, { x: 7, y: 9 }, { x: 5, y: 7 }])
    assert.deepEqual(Board.buildCells(0, 2).map(Board.pointOf), [[1, 0], [0, 1], [1, 1], [0, 0], [2, 0], [0, 2]].map(([x, y]) => ({ x, y })))
})
