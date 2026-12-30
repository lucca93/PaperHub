// LANDMARKS: scenarios, stack, suitability of the contracts and proof that every game comes to an end.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { TILES, LANDMARKS, countEdges } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { BUILDINGS, kindOf } from '../../modules/ch.paperhub.landmarken/rules/buildings.mjs'
import { WORKS } from '../../modules/ch.paperhub.landmarken/rules/works.mjs'
import { SCENARIOS } from '../../modules/ch.paperhub.landmarken/rules/scenarios.mjs'
import { EVENTS } from '../../modules/ch.paperhub.landmarken/rules/events.mjs'
import { CHARACTERS, COATS, LEVELS, coatById } from '../../modules/ch.paperhub.landmarken/rules/characters.mjs'
import { GROUPS, buildStack, createRandom, groupOf } from '../../modules/ch.paperhub.landmarken/rules/deck.mjs'
import { ORDERS, dealOrders, orderById, suits } from '../../modules/ch.paperhub.landmarken/rules/orders.mjs'
import { NO_PLACE, cellOf, createBoard, fits, frontier, networks, placeOwner, put, reachable, tileAt } from '../../modules/ch.paperhub.landmarken/rules/board.mjs'
import { placements, totalTurns } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { LENGTH_IDS, SCENARIO_IDS, numberOf, playOut, start } from './landmarken-hilfe.mjs'

test('Zufall: wiederholbar, gleichmässig, fortsetzbar', () => {
    const a = createRandom(7), b = createRandom(7), counts = new Array(10).fill(0)
    for (let i = 0; i < 20000; i++) { const value = a.below(10); assert.equal(value, b.below(10)); counts[value]++ }
    assert.ok(counts.every(count => count > 1800 && count < 2200), counts.join())
    assert.equal(createRandom(a.value).next(), b.next())
    assert.deepEqual(a.shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5])
})

test('Startkarten sind gültig und bieten viele Anlegestellen', () => {
    assert.deepEqual(SCENARIOS.map(scenario => scenario.id), SCENARIO_IDS)
    for (const scenario of SCENARIOS) {
        const board = createBoard([])
        scenario.start.forEach(([id, x, y, rot], at) => {
            const tile = numberOf(id)
            assert.ok(tile >= 0, id)
            assert.ok(at === 0 ? x === 7 && y === 7 : fits(board, cellOf(x, y), tile, rot), scenario.id + ': ' + id)
            put(board, cellOf(x, y), tile, rot)
        })
        assert.ok(frontier(board).length >= 9, scenario.id)
        assert.ok(scenario.start.some(([id]) => (TILES[numberOf(id)].landmark && LANDMARKS[TILES[numberOf(id)].landmark].place)), 'ein neutraler Ort liegt bereit')
        assert.match(scenario.text, /^[^.!?]+[.!?] [^.!?]+[.!?]$/, 'zwei Sätze')
        for (const id of Object.keys(scenario.rule.points || {}).concat(Object.keys(scenario.rule.cheaper || {}))) assert.ok(kindOf(id))
        assert.equal(scenario.rule.text === '', scenario.id === 'koenigreich')
        for (const id of scenario.without) assert.ok(EVENTS.some(event => event.id === id))
        assert.equal(TILES.every(tile => Number.isInteger(tile.weight[scenario.column])), true)
    }
})

test('Salzstrasse beginnt mit einer Strasse über 5 Plättchen ohne Ort, Fernweg ist nirgends schon halb erfüllt', () => {
    for (const scenario of SCENARIOS) {
        const board = createBoard(scenario.start.map(([id, x, y, rot]) => ({ x, y, tile: numberOf(id), rot, building: null }))), free = cell => placeOwner(board, cell, false) === NO_PLACE
        const longest = Math.max(0, ...networks(board, false).filter(net => net.every(free)).map(net => net.length))
        if (scenario.id === 'salz') assert.equal(longest, 5)
        if (!suits(orderById('fernweg'), scenario.id, 'kurz')) { assert.equal(scenario.id, 'salz'); continue }
        assert.ok(longest <= 2, scenario.id + ': Strasse ohne Ort über ' + longest)
        for (const cell of board.cells) if (countEdges(tileAt(board, cell).edges, 'S') && !free(cell)) for (const end of reachable(board, cell, false)) assert.ok(end.length <= 3, scenario.id + ': Orte liegen schon ' + end.length + ' auseinander')
    }
})

test('Meisterwerke: Eignung je Landschaft und genug Bauplätze', () => {
    assert.equal(WORKS.length, 9)
    for (const scenario of SCENARIOS) {
        const total = TILES.reduce((sum, tile) => sum + tile.weight[scenario.column], 0), share = test => TILES.reduce((sum, tile) => sum + (test(tile.edges) ? tile.weight[scenario.column] : 0), 0) / total
        const suited = WORKS.filter(work => !work.scenarios || work.scenarios.includes(scenario.id))
        assert.equal(suited.some(work => work.id === 'bergfeste'), share(edges => edges.includes('B')) >= 0.2, scenario.id + ': Bergfeste nur mit genug Gebirge')
        assert.ok(suited.length >= 7)
        for (const work of suited) assert.ok(share(work.fits) >= 0.065, scenario.id + ' ' + work.id + ' ' + share(work.fits))
    }
})

test('Stapel: jede Gruppe trifft ihren Anteil bis auf ein Plättchen', () => {
    const pickable = new Set()
    for (const scenario of SCENARIOS) {
        const weights = GROUPS.map((_, group) => TILES.reduce((sum, tile) => sum + (groupOf(tile) === group ? tile.weight[scenario.column] : 0), 0))
        const total = weights.reduce((sum, weight) => sum + weight, 0)
        for (let seed = 1; seed <= 40; seed++) for (const size of [26, 57, 96]) {
            const stack = buildStack(createRandom(seed), scenario.column, size), counts = GROUPS.map(() => 0)
            assert.equal(stack.length, size)
            for (const number of stack) { counts[groupOf(TILES[number])]++; pickable.add(number); assert.ok(TILES[number].weight[scenario.column] > 0) }
            counts.forEach((count, group) => assert.ok(Math.abs(count - size * weights[group] / total) < 1.000001, scenario.id + ' ' + GROUPS[group].id + ' ' + count))
            const special = stack.filter(number => TILES[number].landmark).length / size
            assert.ok(special > 0.12 && special < 0.45, scenario.id + ' ' + special)
        }
    }
    assert.equal(pickable.size, TILES.length, 'jedes Plättchen kommt irgendwo vor')
})

test('Jede Partie geht zu Ende: alle Szenarien, Längen und Personenzahlen, viele Startwerte', () => {
    let games = 0
    for (const scenario of SCENARIO_IDS) for (const length of LENGTH_IDS) for (const players of [2, 3, 4]) for (let seed = 1; seed <= 4; seed++) {
        const state = playOut(start(seed * 1009 + players, { scenario, length, players, events: seed % 2 > 0, works: seed > 2, gifts: seed % 4 > 1 }), seed, (before, action, answer) => {
            // Whoever is up can always place. playOut checks this on every move, here also at the start of the turn.
            if (answer.state.phase === 'legen' && seed === 1 && action.type === 'ende') assert.ok([0, 1, 2, 'merk'].some(slot => placements(answer.state, slot).length))
        })
        assert.equal(state.turn, totalTurns(state), 'kein vorzeitiges Ende')
        assert.equal(state.tiles.length, SCENARIOS.find(entry => entry.id === scenario).start.length + totalTurns(state))
        for (let seat = 0; seat < players; seat++) assert.equal(state.tiles.filter(entry => entry.by === seat).length, state.rounds, 'gleich viele Züge')
        assert.deepEqual(state.result.ranking.flat().sort(), state.players.map((_, seat) => seat))
        games++
    }
    assert.equal(games, 252)
})

test('Aufträge: genug und erfüllbar in jedem Szenario', () => {
    const grounds = { siedler: 'dorf', stadtherr: 'dorf', kornkammer: 'hof', waldwirt: 'saegewerk', steinhauer: 'steinbruch', seefahrer: 'hafen', burgherr: 'burg', muellerin: 'hof' }
    for (const scenario of SCENARIOS) {
        LENGTH_IDS.forEach((length, at) => {
            const fitting = ORDERS.filter(order => suits(order, scenario.id, length)), own = new Array(4).fill(BALANCE.ownOrders[length])
            own[2] += BALANCE.gifts.adelheid.orders
            assert.ok(fitting.length >= 20 && fitting.length >= BALANCE.commonOrders + own.reduce((sum, count) => sum + count, 0), scenario.id)
            assert.ok(fitting.filter(order => order.common !== false).length >= 12, scenario.id)
            for (let seed = 1; seed < 20; seed++) {
                const deal = dealOrders(createRandom(seed), scenario.id, length, BALANCE.commonOrders, own), all = deal.common.concat(...deal.own)
                assert.equal(new Set(all).size, all.length)
                assert.deepEqual([deal.common.length, deal.own.map(list => list.length)], [BALANCE.commonOrders, own])
                assert.ok(deal.common.every(id => orderById(id).common !== false), 'Zählaufträge gibt es nur als eigene')
                assert.ok(all.every(id => id && fitting.some(order => order.id === id)))
            }
            const stack = buildStack(createRandom(3), scenario.column, BALANCE.rounds[length] * 2 + 6)
            for (const order of fitting) if (grounds[order.id]) {
                const places = stack.filter(number => kindOf(grounds[order.id]).fits(TILES[number].edges)).length
                assert.ok(places >= 2 * BALANCE.orderNeed[order.id][at], scenario.id + ' ' + order.id + ' ' + length + ': ' + places + ' Bauplätze')
            }
        })
    }
})

test('Wappen, Stufen und Figuren', () => {
    assert.deepEqual([COATS.length, LEVELS.length, CHARACTERS.length, EVENTS.length], [6, 4, 6, 12])
    assert.deepEqual(LEVELS.map(level => [level.id, level.name]), [['lehrling', 'Lehrling'], ['geselle', 'Geselle'], ['meister', 'Meister'], ['fuerst', 'Fürst']], 'die leichteste zuerst')
    for (const level of LEVELS) assert.match(level.text, /^[A-ZÄÖÜ][^!ß]+\.$/)
    assert.equal(new Set(COATS.map(coat => coat.color)).size, 6)
    assert.equal(new Set(CHARACTERS.map(character => character.coat)).size, 6)
    for (const character of CHARACTERS) assert.ok(coatById(character.coat) && character.likes.every(id => kindOf(id)))
})

test('Texte von Gebäuden, Meisterwerken und Ereignissen nehmen ihre Zahlen aus der Balance', () => {
    const { hof } = BALANCE.buildings, before = [kindOf('muehle').text, kindOf('hof').text, EVENTS[0].text]
    BALANCE.millPoints += 40; hof.income[2] += 40; BALANCE.events.duerre.price[2] += 40
    const after = [kindOf('muehle').text, kindOf('hof').text, EVENTS[0].text]
    BALANCE.millPoints -= 40; hof.income[2] -= 40; BALANCE.events.duerre.price[2] -= 40
    after.forEach((text, at) => assert.ok(text !== before[at] && /4\d/.test(text), text))
    assert.equal(kindOf('muehle').text, before[0])
    for (const kind of BUILDINGS.concat(WORKS)) for (const text of [kind.text, kind.ground]) assert.match(text, /^[A-ZÄÖÜ][^!ß]+\.$/, kind.id)
    for (const event of EVENTS) assert.match(event.text, /^[A-ZÄÖÜ][^!ß]+\.$/, event.id)
    assert.deepEqual([kindOf('constructor'), kindOf('schloss'), kindOf(null), kindOf(undefined)], [null, null, null, null])
})

test('Quelltext: UTF-8 ohne BOM, Schweizer Schreibweise, nur Sprachmittel für V4', () => {
    const folder = new URL('../../modules/ch.paperhub.landmarken/rules/', import.meta.url)
    const own = ['advice', 'balance', 'board', 'buildings', 'characters', 'chronicle', 'deck', 'engine', 'events', 'gifts', 'orders', 'save', 'scenarios', 'tiles', 'words', 'works'].map(name => name + '.mjs')
    const present = readdirSync(folder)
    for (const name of own) {
        assert.ok(present.includes(name))
        const source = readFileSync(new URL(name, folder), 'utf8'), code = source.replace(/\/\/.*|"(?:\\.|[^"\\])*"/g, '')
        assert.notEqual(source.charCodeAt(0), 0xfeff)
        assert.doesNotMatch(source, /ß|\t|\r/)
        assert.doesNotMatch(code, /structuredClone|\?\.|\?\?|\.\.\.|\.flat\b|\.at\(|\basync\b|\bawait\b|import\.meta|console|Math\.random|\bDate\b|setTimeout|Object\.(?:entries|values|fromEntries)/, name)
    }
})
