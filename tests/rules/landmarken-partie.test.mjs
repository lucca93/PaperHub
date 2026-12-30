// LANDMARKS: turn sequence, buildings, bank, events, contracts and final scoring.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TILES } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { BALANCE, RUBRICS } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { BUILDINGS, numbersOf } from '../../modules/ch.paperhub.landmarken/rules/buildings.mjs'
import { goodsText, pointsText } from '../../modules/ch.paperhub.landmarken/rules/words.mjs'
import { ORDERS, orderProgress } from '../../modules/ch.paperhub.landmarken/rules/orders.mjs'
import {
    NAME_LIMIT, apply, bankRate, buildOptions, buildsLeft, canAfford, eventIn, income, newGame, placements, preview, progress, resultOf, roundsLeft, sites, standings, storeLimitOf, totalTurns, tradePlan
} from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { LENGTH_IDS, SCENARIO_IDS, freeze, must, numberOf, playOut, start, withTiles } from './landmarken-hilfe.mjs'

const PLAIN = ['kornfeld', 'kornfeld', 'kornfeld']
function table(tiles, change = {}, display = PLAIN) {
    const state = withTiles(start(1, { events: false, players: change.seats || 2 }), tiles)
    state.players = state.players.map((player, seat) => ({ ...player, goods: (change.goods || [])[seat] || [5, 5, 5, 5], orders: [] }))
    state.orders = []
    state.display = display.map(numberOf)
    return freeze(Object.assign(state, change))
}
// Map with one placed tile in the middle, ready to build
const site = (id, change, more = []) => table([[id, 7, 7, 0], ...more], { phase: 'bauen', placed: { x: 7, y: 7 }, ...change })
const build = (building, x = 7, y = 7) => ({ type: 'bauen', building, x, y })
const option = (state, building, x = 7, y = 7) => buildOptions(state).find(entry => entry.building === building && entry.x === x && entry.y === y)
const COST = Object.fromEntries(BUILDINGS.map(kind => [kind.id, numbersOf(kind.id, 'kurz')]))      // start() sets up short games
const goodsLeft = (goods, cost) => goods.map((amount, i) => amount - cost[i])
const line = (answer, kind) => { assert.ok(answer.ok, answer.error); return answer.items.find(item => item.kind === kind) }

test('Neue Partie: Vorrat, Auslage, Aufträge, Wiederholbarkeit', () => {
    for (const length of LENGTH_IDS) for (const players of [2, 3, 4]) {
        const state = start(12, { length, players })
        assert.deepEqual(state, start(12, { length, players }))
        assert.notDeepEqual(state.stack, start(13, { length, players }).stack)
        assert.equal(state.stack.length + 3, totalTurns(state) + 4 + players)
        assert.equal(state.orders.length, 3)
        const ids = state.players.flatMap(player => player.orders).concat(state.orders).map(order => order.id)
        assert.equal(ids.length, 3 + players * (length === 'lang' ? 3 : 2))
        assert.equal(new Set(ids).size, ids.length, 'alle Aufträge sind verschieden')
        assert.deepEqual(state.players.map(player => player.goods), state.players.map((_, seat) => BALANCE.startGoods.map((amount, i) => amount + BALANCE.seatBonus[seat][i])))
        assert.deepEqual(JSON.parse(JSON.stringify(state)), state, 'reines JSON')
    }
    const odd = newGame({ scenario: 'fluss', length: 'kurz', events: 0, players: [{ name: '  ', coat: 'x', kind: 'mensch' }, { name: 'B'.repeat(60), kind: 'computer', level: 'gott' }], chapter: 'gibtesnicht' }, -5)
    assert.equal(odd.players[0].name, 'Person 1')
    assert.deepEqual([odd.players[1].name.length, NAME_LIMIT], [14, 14])
    assert.deepEqual([odd.players[0].coat, odd.players[1].level, odd.setup.events], ['hirsch', 'meister', false])
    assert.deepEqual(odd.setup, { scenario: 'fluss', length: 'kurz', events: false, works: false, gifts: false, chapter: null, day: null })
    assert.deepEqual([odd.advised, odd.works, odd.used], [false, [], { hold: false, swap: false, fair: false, builds: 0 }])
    // Figures and crests are always different: the first wish applies, otherwise the first free figure is used.
    const seats = [['jakob', 'turm'], ['jakob', 'turm'], [null, 'adler'], ['kunigunde', 'hirsch']].map(([character, coat]) => ({ name: 'x', kind: 'mensch', character, coat }))
    const table = newGame({ scenario: 'fluss', length: 'kurz', players: seats }, 1).players
    assert.deepEqual(table.map(player => player.character), ['jakob', 'adelheid', 'konrad', 'kunigunde'])
    assert.deepEqual(table.map(player => player.coat), ['turm', 'fisch', 'sonne', 'hirsch'])
    assert.throws(() => newGame({ scenario: 'mond', length: 'kurz', players: [{}, {}] }, 1))
    assert.throws(() => newGame({ scenario: 'fluss', length: 'kurz', players: [{}] }, 1))
})

test('Runden bis zum Schluss', () => {
    const state = start(3)
    assert.equal(roundsLeft(state), BALANCE.rounds.kurz - 1)
    assert.equal(roundsLeft({ ...state, round: BALANCE.rounds.kurz }), 0, 'die letzte Runde läuft')
})

test('Merken und Auslage tauschen: einmal je Zug, vor dem Legen', () => {
    const state = freeze(start(4)), first = state.display[1]
    const kept = apply(state, { type: 'merken', slot: 1 })
    assert.equal(kept.state.players[0].hold, first)
    assert.equal(kept.state.display[1], state.stack[0], 'die Lücke ist sofort gefüllt')
    assert.equal(apply(kept.state, { type: 'merken', slot: 0 }).ok, false)
    assert.equal(apply(kept.state, { type: 'auslage' }).ok, false)
    const spot = placements(kept.state, 'merk')[0]
    if (spot) assert.equal(must(kept.state, { type: 'legen', slot: 'merk', x: spot.x, y: spot.y, rot: spot.rots[0] }).players[0].hold, null)

    const swapped = apply(state, { type: 'auslage' })
    assert.deepEqual(swapped.state.display, state.stack.slice(0, 3))
    assert.deepEqual(swapped.state.stack.slice(-3), state.display, 'die alten kommen unter den Stapel')
    assert.equal(swapped.state.players[0].goods[3], BALANCE.startGoods[3] - BALANCE.swapCost)
    const poor = structuredClone(state)
    poor.players[0].goods[3] = 0
    assert.equal(apply(poor, { type: 'auslage' }).ok, false)
    poor.players[0].hold = 3
    assert.equal(apply(poor, { type: 'merken', slot: 0 }).error, 'Dein Merkplatz ist besetzt.')
    for (const slot of [3, -1, 'merk', null, '0', undefined, 'constructor']) assert.equal(apply(state, { type: 'merken', slot }).ok, false)
})

test('Reihenfolge der Phasen', () => {
    const state = freeze(start(4))
    assert.equal(apply(state, { type: 'ende' }).error, 'Lege zuerst ein Plättchen.')
    assert.equal(apply(state, build('hof')).ok, false)
    const slot = [0, 1, 2].find(at => placements(state, at).length), spot = placements(state, slot)[0]
    const laid = must(state, { type: 'legen', slot, x: spot.x, y: spot.y, rot: spot.rots[0] })
    assert.equal(laid.phase, 'bauen')
    assert.deepEqual(laid.placed, { x: spot.x, y: spot.y })
    assert.equal(laid.display[slot], null)
    assert.deepEqual(placements(laid, 0), [])
    for (const action of [{ type: 'merken', slot: 0 }, { type: 'auslage' }, { type: 'legen', slot: 0, x: 0, y: 0, rot: 0 }]) assert.equal(apply(laid, action).ok, false)
    const next = must(laid, { type: 'ende' })
    assert.deepEqual([next.current, next.turn, next.phase, next.placed, next.display.includes(null)], [1, 1, 'legen', null, false])
    for (const action of [null, undefined, {}, 5, 'ende', { type: 'toString' }, { type: '__proto__' }, { type: ['ende'] }]) assert.equal(apply(state, action).ok, false)
})

test('Boden jedes Gebäudes auf allen Plättchen', () => {
    const count = (edges, letters) => [...edges].filter(edge => letters.includes(edge)).length
    const allowed = {
        hof: edges => count(edges, 'W') >= 2, saegewerk: edges => count(edges, 'F') > 0, steinbruch: edges => count(edges, 'B') > 0,
        muehle: edges => count(edges, 'R') > 0 || count(edges, 'W') >= 2, handelsposten: edges => count(edges, 'S') > 0,
        dorf: edges => count(edges, 'WS') > 0, burg: edges => edges !== 'MMMM', hafen: edges => count(edges, 'RM') > 0
    }
    for (const tile of TILES) {
        const state = site(tile.id, { goods: [[9, 9, 9, 9]] })
        for (const id in allowed) {
            assert.equal(apply(state, build(id)).ok, allowed[id](tile.edges), id + ' auf ' + tile.id)
            assert.equal(option(state, id).reason === '', allowed[id](tile.edges))
        }
        assert.equal(apply(state, build('stadt')).ok, false)
    }
})

test('Bauplatz: neues Plättchen und acht Felder darum, ohne Gebäude, einmal je Zug', () => {
    const more = [['kornfeld', 8, 7, 0], ['kornfeld', 8, 8, 0], ['kornfeld', 9, 7, 0], ['kornfeld', 7, 8, 0, 'hof', 1]]
    const state = site('kornfeld', {}, more)
    assert.ok(apply(state, build('hof', 8, 8)).ok)
    assert.equal(apply(state, build('hof', 9, 7)).error, 'Du baust nur auf dem neuen Plättchen oder direkt daneben.')
    assert.equal(apply(state, build('hof', 7, 8)).error, 'Hier steht schon ein Gebäude.')
    assert.equal(apply(state, build('hof', 1, 1)).error, 'Hier liegt kein Plättchen.')
    assert.equal(apply(state, build('schloss')).ok, false)
    assert.equal(apply(state, build('dom')).error, 'Der Dom gehört nicht zu dieser Partie.')
    assert.deepEqual([buildsLeft(state), buildsLeft(must(state, build('hof')))], [1, 0])
    assert.equal(apply(state, build('constructor')).ok, false)
    const built = must(state, build('hof'))
    assert.equal(apply(built, build('hof', 8, 7)).error, 'Du hast in diesem Zug schon gebaut.')
    assert.deepEqual(buildOptions(built), [])
    assert.deepEqual(sites(state).map(entry => [entry.x, entry.y]), [[7, 7], [8, 7], [8, 8]])
    assert.ok(sites(state).every(entry => entry.options.length === BUILDINGS.length - 1))
})

test('Stadt: Ausbau eines eigenen Dorfs, auch weit weg', () => {
    const state = site('kornfeld', {}, [['kornfeld', 8, 7, 0], ['kornfeld', 9, 7, 0], ['kornfeld', 10, 7, 0, 'dorf', 0], ['kornfeld', 11, 7, 0, 'dorf', 1]])
    const answer = apply(state, build('stadt', 10, 7))
    const { cost, points } = COST.stadt
    assert.equal(answer.state.players[0].tally.gebaeude, points)
    assert.deepEqual(answer.state.players[0].goods, goodsLeft([5, 5, 5, 5], cost))
    assert.equal(line(answer, 'bauen').text, 'Aus dem Dorf wird eine Stadt. Sie bringt ' + points + ' Punkte und kostet ' + goodsText(cost) + '.')
    assert.equal(apply(state, build('stadt', 11, 7)).ok, false, 'fremdes Dorf')
    assert.equal(apply(state, build('stadt', 7, 7)).ok, false, 'kein Dorf')
    assert.ok(option(state, 'stadt', 10, 7) && !option(state, 'stadt', 11, 7))
})

test('Kosten, Landmarken und Nachlass', () => {
    const cost = (tile, building, change) => option(site(tile, change), building).cost
    // Discount on the largest cost type first, on a tie in the order wood, stone, food, gold
    const cheaper = start => {
        const left = start.slice()
        for (let n = 0; n < BALANCE.landmarkDiscount; n++) { const most = left.indexOf(Math.max(...left)); if (left[most]) left[most]-- }
        return left
    }
    const less = (start, minus) => start.map((amount, i) => Math.max(0, amount - minus[i]))
    assert.deepEqual(cost('kornfeld', 'dorf'), COST.dorf.cost)
    for (const [tile, building] of [['weiler', 'dorf'], ['bergruine', 'burg'], ['bergwerk', 'steinbruch'], ['holzschlag', 'saegewerk'], ['gutshof', 'hof'], ['strassenmarkt', 'handelsposten'], ['faehrstelle', 'hafen'], ['wassermuehle', 'muehle']]) {
        assert.deepEqual(cost(tile, building), cheaper(COST[building].cost), building)
        assert.equal(COST[building].cost.reduce((sum, amount) => sum + amount, 0) - cost(tile, building).reduce((sum, amount) => sum + amount, 0), BALANCE.landmarkDiscount)
    }
    assert.deepEqual(cost('kloster', 'dorf'), COST.dorf.cost, 'das Kloster macht nichts günstiger')
    assert.deepEqual(cost('kornfeld', 'hof', { event: 'fruehling' }), less(COST.hof.cost, [1, 0, 0, 0]))
    assert.deepEqual(cost('weiler', 'dorf', { event: 'fruehling' }), cheaper(less(COST.dorf.cost, [1, 0, 0, 0])))
    assert.deepEqual(cost('kornfeld', 'burg', { setup: { scenario: 'alpen', length: 'kurz', events: false } }), less(COST.burg.cost, [0, 1, 0, 0]))
    for (const kind of BUILDINGS) assert.deepEqual(numbersOf(kind.id, 'mittel'), BALANCE.buildings[kind.id], 'erst kurze Partien haben eigene Zahlen')
    assert.deepEqual(option(site('kornfeld', { setup: { scenario: 'koenigreich', length: 'lang' } }), 'dorf').cost, BALANCE.buildings.dorf.cost)
    const answer = apply(site('weiler'), build('dorf')), worth = COST.dorf.points, extra = BALANCE.landmarkPoints
    assert.equal(line(answer, 'landmarke').text, 'Die Landmarke «Weiler» passt dazu und bringt ' + pointsText(extra) + '.')
    assert.deepEqual([answer.state.players[0].tally.gebaeude, answer.state.players[0].tally.landmarken, answer.state.players[0].points], [worth, extra, worth + extra])
    assert.equal(option(site('weiler'), 'dorf').points, worth + extra)
    const lacking = COST.dorf.cost
    assert.ok(lacking[1] > 0 && lacking[2] > 0 && COST.hof.cost[3] > 0)
    const poor = goods => site('kornfeld', { goods: [goods] })
    assert.equal(apply(poor([9, 0, 0, 9]), build('dorf')).error, 'Dir fehlen ' + lacking[1] + ' Stein und ' + lacking[2] + ' Nahrung.')
    assert.equal(apply(poor([9, 9, 9, COST.hof.cost[3] - 1]), build('hof')).error, 'Dir fehlt 1 Gold.')
    assert.equal(line(apply(site('flusslauf', { setup: { scenario: 'fluss', length: 'kurz', events: false } }), build('muehle')), 'bauen').points, COST.muehle.points + 1)
})

test('Bank: Kurs, Grenzen und erreichbare Gebäude', () => {
    const state = site('kornfeld', { goods: [[6, 0, 8, 0]] })
    for (const give of ['holz', 'stein', 'nahrung', 'gold']) assert.equal(bankRate(state, give), 3)
    const answer = apply(state, { type: 'tauschen', give: 'holz', take: 'stein', times: 2 })
    assert.deepEqual(answer.state.players[0].goods, [0, 2, 8, 0])
    assert.equal(line(answer, 'tauschen').text, 'Die Bank nimmt 6 Holz und gibt 2 Stein.')
    assert.equal(apply(state, { type: 'tauschen', give: 'holz', take: 'stein', times: 3 }).ok, false)
    assert.equal(apply(state, { type: 'tauschen', give: 'holz', take: 'nahrung', times: 2 }).error, 'Dein Lager für Nahrung ist voll.')
    for (const wrong of [{ give: 'holz', take: 'holz' }, { give: 'erz', take: 'holz' }, { give: 'holz' }, { give: 'holz', take: 'gold', times: 0 }, { give: 'holz', take: 'gold', times: -1 }, { give: 'holz', take: 'gold', times: 1.5 }, { give: 'holz', take: 'gold', times: null }]) assert.equal(apply(state, { type: 'tauschen', ...wrong }).ok, false)
    assert.ok(apply(table([['kornfeld', 7, 7, 0]]), { type: 'tauschen', give: 'holz', take: 'gold' }).ok, 'auch vor dem Legen')
    for (const [kind, tile] of [['handelsposten', 'landstrasse'], ['hafen', 'flusslauf']]) {
        assert.equal(bankRate(site('kornfeld', {}, [[tile, 3, 3, 0, kind, 0]]), 'gold'), 2)
        assert.equal(bankRate(site('kornfeld', { event: 'markt' }, [[tile, 3, 3, 0, kind, 0]]), 'holz'), 1)
        assert.equal(bankRate(site('kornfeld', {}, [[tile, 3, 3, 0, kind, 1]]), 'holz'), 3, 'fremde Betriebe helfen nicht')
    }
    assert.equal(bankRate(site('kornfeld', { event: 'markt' }), 'holz'), 2)

    // trade and tradePlan compared with an exhaustive search over all trade sequences
    for (let n = 0; n < 60; n++) {
        const goods = [n % 7, (n * 3) % 5, (n * 5) % 8, (n * 7) % 4], here = site('landstrasse', { goods: [goods] })
        for (const entry of buildOptions(here)) {
            const seen = new Set()
            const search = own => {
                if (entry.cost.every((amount, i) => own[i] >= amount)) return true
                if (seen.has(own.join())) return false
                seen.add(own.join())
                return own.some((amount, give) => amount >= 3 && own.some((_, take) => take !== give && search(own.map((value, i) => value - (i === give ? 3 : 0) + (i === take ? 1 : 0)))))
            }
            assert.equal(entry.affordable, entry.cost.every((amount, i) => goods[i] >= amount))
            assert.equal(entry.trade, !entry.affordable && search(goods), goods + ' für ' + entry.building)
            const plan = tradePlan(here, entry.cost)
            assert.equal(plan !== null, entry.affordable || entry.trade)
            if (!plan) continue
            const after = plan.actions.reduce(must, here).players[0].goods
            assert.deepEqual(after, goods.map((amount, i) => amount - plan.gives[i] + plan.gets[i]))
            assert.ok(entry.cost.every((amount, i) => after[i] >= amount), 'nach dem Tausch reicht es')
            assert.equal(plan.actions.length > 0, entry.trade)
        }
    }
})

test('Tausch gibt vom Reichlichsten, und bezahlbar heisst ohne Tausch', () => {
    const state = site('kornfeld', { goods: [[4, 0, 8, 7], [9, 9, 9, 0]] })
    assert.deepEqual(tradePlan(state, [1, 2, 0, 0]), { gives: [0, 0, 3, 3], gets: [0, 2, 0, 0], actions: [{ type: 'tauschen', give: 'nahrung', take: 'stein', times: 1 }, { type: 'tauschen', give: 'gold', take: 'stein', times: 1 }] })
    assert.equal(tradePlan(state, [4, 9, 8, 7]), null)
    assert.deepEqual(tradePlan(state, [1, 0, 1, 1]), { gives: [0, 0, 0, 0], gets: [0, 0, 0, 0], actions: [] })
    assert.deepEqual([canAfford(state, 0, 'hof'), canAfford(state, 1, 'hof'), canAfford(state, 0, 'steinbruch'), canAfford(state, 0, 'burg')], [true, false, true, false])
})

test('Lager: höchstens 9, der Rest verfällt', () => {
    const state = table([['kornfeld', 7, 7, 0]], { goods: [[0, 0, 8, 0]] })
    const answer = apply(state, { type: 'legen', slot: 0, x: 8, y: 7, rot: 0 })
    assert.equal(answer.state.players[0].goods[2], 9)
    assert.deepEqual(line(answer, 'legen').goods, [0, 0, 1, 0])
    assert.equal(line(answer, 'legen').text, '«Kornfeld» bringt 1 Nahrung.')
    assert.deepEqual(line(answer, 'verfall'), { kind: 'verfall', player: 0, lost: [0, 0, 1, 0], text: 'Lager voll: 1 Nahrung verfällt.' })
    assert.equal(line(apply(table([['kornfeld', 7, 7, 0]], { goods: [[0, 0, 9, 0]] }), { type: 'legen', slot: 0, x: 8, y: 7, rot: 0 }), 'legen').text, '«Kornfeld» bringt nichts.')
    assert.equal(storeLimitOf(state, 0), BALANCE.storeLimit)
})

test('Lieferung der Betriebe', () => {
    const more = [['kornfeld', 1, 1, 0, 'hof', 0], ['kornfeld', 2, 1, 0, 'hof', 0], ['waldrand', 3, 1, 0, 'saegewerk', 0], ['bergwerk', 4, 1, 0, 'steinbruch', 0], ['landstrasse', 5, 1, 0, 'handelsposten', 0], ['flusslauf', 6, 1, 0, 'hafen', 0], ['kornfeld', 9, 9, 0, 'hof', 1]]
    const at = change => income(site('kornfeld', change, more), 0)
    assert.deepEqual(at({}), [1, 1, 3, 1])
    assert.deepEqual(at({ round: 2 }), [1, 1, 3, 2], 'Bergwerk liefert jede zweite Runde Gold')
    const answer = apply(site('kornfeld', { goods: [[0, 0, 0, 0]] }, more), { type: 'ende' })
    assert.deepEqual(answer.state.players[0].goods, [1, 1, 3, 1])
    assert.equal(line(answer, 'lieferung').text, 'Die eigenen Betriebe liefern 1 Holz, 1 Stein, 3 Nahrung und 1 Gold.')
})

test('Überschwemmung und Rohstofffund', () => {
    const flood = site('flusslauf', { event: 'flut' }, [['kornfeld', 8, 7, 0], ['flusslauf', 9, 7, 0, 'dorf', 0]])
    assert.match(apply(flood, build('muehle')).error, /^Überschwemmung/)
    assert.match(apply(flood, build('stadt', 9, 7)).error, /^Überschwemmung/)
    assert.ok(apply(flood, build('muehle', 8, 7)).ok)
    const find = apply(table([['kornfeld', 7, 7, 0]], { event: 'fund', goods: [[0, 0, 0, 0]] }, ['huegel', 'kornfeld', 'kornfeld']), { type: 'legen', slot: 0, x: 8, y: 7, rot: 0 })
    assert.deepEqual(find.state.players[0].goods, [0, 2, 1, 1])
    assert.equal(line(apply(table([['kornfeld', 7, 7, 0]], { event: 'fund' }), { type: 'legen', slot: 0, x: 8, y: 7, rot: 0 }), 'ertrag'), undefined)
})

test('Ereignisse: jede dritte Runde, vorher angekündigt, abschaltbar', () => {
    for (const scenario of SCENARIO_IDS) {
        const seen = []
        playOut(start(9, { scenario, length: 'lang' }), 5, (before, action, answer) => {
            const { state } = answer
            assert.equal(state.event, eventIn(state, state.round))
            assert.equal(state.event !== null, state.round % 3 === 0)
            if (state.phase !== 'ende' && state.round > before.round) {
                assert.equal(state.event, before.nextEvent, 'was angekündigt war, tritt ein')
                if (state.event) seen.push(state.event)
            }
        })
        assert.equal(seen.length, 7)
        assert.equal(new Set(seen.slice(0, 6)).size, 6, 'keine schnelle Wiederholung')
        if (scenario === 'inseln') assert.ok(!seen.includes('flut') && !seen.includes('fund'))
        if (scenario === 'inseln' || scenario === 'fluss') assert.ok(!seen.includes('pilger'))
    }
    playOut(start(9, { length: 'lang', events: false }), 5, (before, action, answer) => assert.ok(answer.state.event === null && answer.state.nextEvent === null))
})

test('Aufträge: der erste zählt mehr, eigene fest, keiner doppelt', () => {
    const { orderFirst: first, orderLater: later, orderOwn: mine, orderNeed } = BALANCE, gold = orderNeed.schatzkammer[0]
    const own = [['kornfeld', 1, 1, 0, 'burg', 0], ['kornfeld', 3, 1, 0, 'burg', 1]]
    const state = structuredClone(site('kornfeld', { goods: [[5, 5, 5, gold], [5, 5, 5, 5]] }, own))
    assert.equal(orderNeed.burgherr[0], 1)
    state.orders = [{ id: 'burgherr', done: [], rounds: [] }]
    state.players[0].orders = [{ id: 'schatzkammer', done: false }]
    state.players[1].orders = [{ id: 'siedler', done: false }]
    assert.deepEqual(progress(state, 0).map(order => [order.id, order.common, order.have, order.need, order.done, order.first, order.worth]), [['burgherr', true, 1, 1, false, true, first], ['schatzkammer', false, gold, gold, false, false, mine]])
    const answer = apply(freeze(state), { type: 'ende' })
    const told = (result, seat) => result.items.filter(item => item.kind === 'auftrag' && item.player === seat).map(item => [item.order, item.common, item.first, item.points, item.text])
    assert.deepEqual(told(answer, 0), [
        ['burgherr', true, true, first, 'Der gemeinsame Auftrag «Burgherr» ist zuerst erfüllt und bringt ' + first + ' Punkte.'],
        ['schatzkammer', false, false, mine, 'Der eigene Auftrag «Schatzkammer» ist erfüllt und bringt ' + mine + ' Punkte.']])
    assert.deepEqual(told(answer, 1).map(entry => entry.slice(1, 4)), [[true, true, first]], 'in derselben Runde gilt auch die zweite Person als erste')
    assert.deepEqual(answer.state.orders[0], { id: 'burgherr', done: [0, 1], rounds: [1, 1] })
    assert.deepEqual(progress(answer.state, 1).map(order => [order.done, order.first, order.worth]), [[true, true, first], [false, false, mine]])
    // One round later the same contract counts for less.
    const late = { ...state, round: 2, turn: 2, orders: [{ id: 'burgherr', done: [1], rounds: [1] }] }
    assert.deepEqual([progress(late, 0)[0].first, progress(late, 0)[0].worth], [false, later])
    assert.deepEqual(told(apply(freeze(late), { type: 'ende' }), 0)[0], ['burgherr', true, false, later, 'Der gemeinsame Auftrag «Burgherr» ist erfüllt und bringt ' + later + ' Punkte.'])
    const next = must(answer.state, { type: 'legen', slot: 0, x: 8, y: 7, rot: 0 })
    assert.equal(line(apply(next, { type: 'ende' }), 'auftrag'), undefined)
})

test('Fortschritt jedes Auftrags', () => {
    assert.ok(ORDERS.length >= 32)
    const tiles = [
        ['kornfeld', 1, 1, 0, 'muehle', 0], ['kornfeld', 2, 1, 0, 'hof', 0], ['kornfeld', 2, 2, 0, 'hof', 1], ['weiler', 3, 1, 0, 'stadt', 0], ['kornfeld', 4, 2, 0, 'dorf', 0],
        ['waldrand', 10, 1, 1, 'saegewerk', 0], ['waldstreifen', 11, 1, 1], ['waldrand', 12, 1, 3],
        ['bergecke', 10, 9, 1, 'steinbruch', 0], ['bergecke', 11, 9, 2, 'burg', 1], ['flusslauf', 1, 11, 0, 'hafen', 0], ['kornfeld', 3, 11, 0, 'burg', 0]
    ]
    const state = structuredClone(table(tiles))
    state.players[0].tally.gebaeude = 17
    state.routes = [{ kind: 'strasse', a: 1, b: 2, length: 5, turn: 0, players: [0, 1], points: [1, 1] }, { kind: 'wasser', a: 1, b: 2, length: 2, turn: 0, players: [0], points: [1] }, { kind: 'wasser', a: 1, b: 3, length: 8, turn: 0, players: [1], points: [1] }]
    state.areas = [{ key: 1, kind: 'F', size: 3, open: false, turn: 0, players: [0], points: [3] }, { key: 2, kind: 'F', size: 3, open: false, turn: 0, players: [1], points: [3] }]
    const expected = {
        siedler: 2, stadtherr: 1, burgherr: 1, kornkammer: 1, waldwirt: 1, steinhauer: 1, handelsnetz: 2, fernweg: 5, seefahrer: 1, wasserweg: 1, waldhueter: 3, bergvogt: 0,
        schutzherr: 1, vielfalt: 8, speicher: 20, schatzkammer: 5, grenzstein: 1, muellerin: 2, nachbarn: 4, weitsicht: 10, bauherr: 8, baukunst: 17,
        haeuserzeile: 3, dorfplatz: 3, vierwinde: 4, marktweg: 0, landvogt: 1, landeskunde: 4, genauigkeit: 0, heimathafen: 1, grenzstreit: 0, grenznachbar: 1,
        landundwasser: 1, handelspartner: 1, knotenpunkt: 2
    }
    assert.deepEqual(Object.keys(expected).sort(), ORDERS.map(order => order.id).sort())
    for (const id in expected) {
        const now = orderProgress(id, state, 0)
        assert.equal(now.have, expected[id], id)
        assert.ok(Number.isInteger(now.need) && now.need > 0)
        const needs = BALANCE.orderNeed[id]
        assert.ok(needs[0] <= needs[1] && needs[1] <= needs[2], id)
        for (const need of needs) assert.match(ORDERS.find(order => order.id === id).text(need), /^[A-ZÄÖÜ0-9].*\.$/)
    }
})

test('Schlusswertung: offene Gebiete, Mühlen, Vorrat', () => {
    const last = { round: 10, turn: 19, current: 1, goods: [[2, 2, 2, 2], [0, 0, 0, 2]] }
    const tiles = [
        ['waldrand', 1, 3, 1, 'saegewerk', 0], ['waldstreifen', 2, 3, 1], ['waldstreifen', 3, 3, 1], ['waldstreifen', 4, 3, 1], ['waldstreifen', 5, 3, 1],
        ['kornfeld', 9, 9, 0, 'muehle', 0], ['kornfeld', 10, 9, 0, 'hof', 1], ['kornfeld', 8, 9, 0, 'hof', 1], ['kornfeld', 9, 8, 0, 'hof', 0], ['kornfeld', 9, 10, 0, 'hof', 1]
    ]
    const answer = apply(site('kornfeld', last, tiles), { type: 'ende' }), { state } = answer
    const open = Math.floor(Math.min(BALANCE.areaCap, 5 * BALANCE.areaPoints) / 2)
    assert.equal(state.phase, 'ende')
    assert.deepEqual([state.players[0].tally.gebiete, state.players[0].tally.muehlen, state.players[0].tally.vorrat, state.players[1].tally.vorrat], [open, Math.min(BALANCE.millCap, 4 * BALANCE.millPoints), Math.floor(8 / BALANCE.goodsPerPoint), Math.floor(3 / BALANCE.goodsPerPoint)])
    assert.deepEqual(state.areas.map(area => [area.size, area.open, area.points]), [[5, true, [open]]])
    assert.deepEqual(state.result, { ranking: [[0], [1]], winners: [0] })
    assert.equal(line(answer, 'gebiet').text, 'Der grösste Einfluss im offenen Wald aus 5 Plättchen bringt ' + open + ' Punkte.')
    for (const action of [{ type: 'ende' }, { type: 'tauschen', give: 'holz', take: 'gold' }, { type: 'legen', slot: 0, x: 0, y: 0, rot: 0 }]) assert.equal(apply(state, action).ok, false)
    // Completed without a building, built on later: counts in full at the end.
    const closed = [['waldrand', 1, 3, 1], ['waldstreifen', 2, 3, 1, 'saegewerk', 1], ['waldrand', 3, 3, 3]]
    assert.equal(must(site('kornfeld', last, closed), { type: 'ende' }).players[1].tally.gebiete, 3 * BALANCE.areaPoints)
})

test('Gleichstand: Gebäude, dann Rohstoffe, sonst geteilter Sieg', () => {
    const at = (points, goods, tiles) => {
        const state = structuredClone(table([['kornfeld', 7, 7, 0], ...tiles], { seats: 3 }))
        state.players.forEach((player, seat) => { player.points = points[seat]; player.goods = [goods[seat], 0, 0, 0] })
        return state
    }
    const farm = (x, owner) => ['kornfeld', x, 1, 0, 'hof', owner]
    assert.deepEqual(resultOf(at([9, 9, 3], [0, 5, 0], [farm(1, 0)])), { ranking: [[0], [1], [2]], winners: [0] })
    assert.deepEqual(resultOf(at([9, 9, 3], [2, 5, 0], [])), { ranking: [[1], [0], [2]], winners: [1] })
    assert.deepEqual(resultOf(at([9, 3, 9], [2, 5, 2], [])), { ranking: [[0, 2], [1]], winners: [0, 2] })
    assert.deepEqual(standings(at([9, 3, 9], [2, 5, 2], [])), [{ player: 0, points: 9, rank: 1 }, { player: 2, points: 9, rank: 1 }, { player: 1, points: 3, rank: 3 }])
})

test('Passt nichts, wird die Auslage kostenlos getauscht oder die Partie endet', () => {
    const water = numberOf('offenersee'), before = structuredClone(site('kornfeld', {}))
    before.display = [null, water, water]
    before.stack = [...new Array(7).fill(water), numberOf('kornfeld'), water]
    const answer = apply(freeze(before), { type: 'ende' })
    assert.ok(line(answer, 'austausch'))
    assert.ok([0, 1, 2].some(slot => placements(answer.state, slot).length))
    assert.equal(answer.state.players[1].goods[3], 5)
    assert.equal(answer.state.stack.length + 3, 11)

    const held = structuredClone(before)
    held.players[1].hold = numberOf('kornfeld')
    assert.equal(line(apply(held, { type: 'ende' }), 'austausch'), undefined, 'der Merkplatz genügt')

    const stuck = structuredClone(before)
    stuck.stack = new Array(9).fill(water)
    const over = apply(stuck, { type: 'ende' })
    assert.equal(over.state.phase, 'ende')
    assert.ok(over.state.result.winners.length > 0)
    assert.match(line(over, 'ende').text, /endet früher/)
    assert.deepEqual(preview(stuck, { type: 'ende' }).items.map(item => item.kind), [], 'die Vorschau verrät den Stapel nicht')

    const swap = structuredClone(table([['kornfeld', 7, 7, 0]], {}, ['kornfeld', 'offenersee', 'offenersee']))
    swap.stack = new Array(8).fill(water)
    assert.ok(line(apply(freeze(swap), { type: 'auslage' }), 'austausch'))
})

test('Vorschau stimmt mit der Aktion überein und verrät nichts', () => {
    playOut(start(21, { scenario: 'kueste', players: 3 }), 8, (before, action, answer) => {
        const shown = preview(before, action)
        if (['legen', 'bauen', 'tauschen'].includes(action.type) || answer.state.phase === 'ende') assert.deepEqual(shown, answer)
        else {
            assert.equal(shown.state, null)
            const other = structuredClone(before)
            other.stack = other.stack.reverse()
            assert.deepEqual(preview(other, action), shown, 'andere Stapelfolge, gleiche Vorschau')
        }
    })
    assert.equal(preview(start(1), { type: 'ende' }).ok, false)
})

test('Buchhaltung: jede Zeile verständlich, Summen stimmen, alte Zustände bleiben', () => {
    const rubrics = RUBRICS.map(rubric => rubric.id), kinds = new Set()
    SCENARIO_IDS.forEach((scenario, n) => {
        for (const players of [2, 3, 4]) playOut(freeze(start(n * 10 + players, { scenario, players, length: 'mittel', works: true, gifts: players !== 3 })), n + players, (before, action, answer) => {
            freeze(answer.state)
            before.players.forEach((player, seat) => {
                const after = answer.state.players[seat], mine = answer.items.filter(item => item.player === seat)
                assert.equal(after.points - player.points, mine.reduce((sum, item) => sum + (item.points || 0), 0))
                assert.equal(after.points, rubrics.reduce((sum, id) => sum + after.tally[id], 0))
                for (const id of rubrics) assert.equal(after.tally[id] - player.tally[id], mine.filter(item => item.rubric === id).reduce((sum, item) => sum + item.points, 0))
                for (let i = 0; i < 4; i++) {
                    assert.equal(after.goods[i] - player.goods[i], mine.reduce((sum, item) => sum + (item.goods ? item.goods[i] : 0), 0))
                    assert.ok(after.goods[i] >= 0 && after.goods[i] <= storeLimitOf(answer.state, seat))
                }
            })
            for (const item of answer.items) {
                kinds.add(item.kind)
                assert.match(item.text, /^[«A-ZÄÖÜ][^\nß!]{4,170}[.]$/)
                assert.doesNotMatch(item.text, /undefined|NaN|null|ae|oe|(?<![aAeqz])ue/)
                if (item.points) assert.ok(item.text.includes(pointsText(item.points)), item.text)
                if (item.kind === 'auftrag') assert.ok(item.text.includes('«' + ORDERS.find(order => order.id === item.order).name + '»'))
                if (['route', 'gebiet', 'schliessen', 'bauen', 'landmarke', 'anschluss', 'muehle', 'werk'].includes(item.kind)) assert.ok(item.cells.length > 0, item.kind)
            }
            assert.ok(answer.state.log.length <= 40)
            const last = answer.state.log[answer.state.log.length - 1]
            assert.equal(last.turn, before.turn)
            assert.deepEqual(last.items.slice(last.items.length - answer.items.length), answer.items)
        })
    })
    for (const kind of ['legen', 'anschluss', 'route', 'gebiet', 'bauen', 'landmarke', 'tauschen', 'lieferung', 'auftrag', 'ereignis', 'ankuendigung', 'merken', 'auslage', 'muehle', 'vorrat', 'ende', 'ertrag', 'verfall', 'schliessen', 'werk', 'dom']) assert.ok(kinds.has(kind), kind)
})
