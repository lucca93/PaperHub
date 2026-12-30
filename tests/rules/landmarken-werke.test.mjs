// LANDMARKS: masterpieces, gifts, events, special rules, chapters and a referee who recalculates every booking.
import test from 'node:test'
import assert from 'node:assert/strict'
import { RESOURCES, TILES, LANDMARKS } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { BUILDINGS, kindOf, numbersOf } from '../../modules/ch.paperhub.landmarken/rules/buildings.mjs'
import { WORKS } from '../../modules/ch.paperhub.landmarken/rules/works.mjs'
import { GIFTS, giftOf } from '../../modules/ch.paperhub.landmarken/rules/gifts.mjs'
import { CHAPTERS, chapterById, limitsOf } from '../../modules/ch.paperhub.landmarken/rules/chronicle.mjs'
import { CHARACTERS } from '../../modules/ch.paperhub.landmarken/rules/characters.mjs'
import { orderProgress } from '../../modules/ch.paperhub.landmarken/rules/orders.mjs'
import { NEUTRAL, createBoard, placeOwner } from '../../modules/ch.paperhub.landmarken/rules/board.mjs'
import {
    apply, bankRate, bankRates, buildOptions, buildsLeft, canAfford, income, newGame, openKinds, preview, sites, storeLimitOf, swapCostOf, totalTurns, tradePlan, whyNotHold, whyNotSwap
} from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { readState } from '../../modules/ch.paperhub.landmarken/rules/save.mjs'
import {
    LENGTH_IDS, SCENARIO_IDS, at, freeze, gridOf, layTile, modelAreaGains, modelClose, modelRegions, modelRoutePoints, modelRoutes, must, numberOf, playOut, start, withTiles
} from './landmarken-hilfe.mjs'

const N = BALANCE.buildings, copy = value => JSON.parse(JSON.stringify(value))
const ALL = WORKS.map(work => work.id)

// Medium game without contracts with one tile in the middle, ready to build. works: offered masterpieces
function site(id, change = {}, more = [], works = ALL) {
    const { scenario = 'koenigreich', length = 'mittel', characters, gifts = false, seats = 2, ...rest } = change
    const state = withTiles(start(1, { scenario, length, events: false, works: true, gifts, characters, players: seats }), [[id, 7, 7, 0], ...more])
    const owner = work => { const entry = state.tiles.find(one => one.building && one.building.kind === work); return entry ? { id: work, owner: entry.building.owner, turn: -1 } : { id: work, owner: null, turn: null } }
    state.works = works.map(owner)
    state.players = state.players.map((player, seat) => ({ ...player, goods: (rest.goods || [])[seat] || [9, 9, 9, 9], orders: [] }))
    delete rest.goods
    return freeze(Object.assign(state, { orders: [], phase: 'bauen', placed: { x: 7, y: 7 } }, rest))
}
const build = (building, x = 7, y = 7) => ({ type: 'bauen', building, x, y })
const option = (state, building, x = 7, y = 7) => buildOptions(state).find(entry => entry.building === building && entry.x === x && entry.y === y)
const lines = (answer, kind) => { assert.ok(answer.ok, answer.error); return answer.items.filter(item => item.kind === kind).map(item => [item.player, item.points || 0]) }
const text = (answer, kind) => answer.items.find(item => item.kind === kind).text
const laying = (state, change) => freeze({ ...copy(state), phase: 'legen', placed: null, ...change })
const last = state => ({ ...copy(state), turn: totalTurns(state) - 1, round: state.rounds, current: state.players.length - 1 })
const road = (x, kind, owner, id = 'landstrasse') => [id, x, 7, 1, kind, owner]
const value = length => BALANCE.routePoints[length], half = length => Math.ceil(value(length) / 2)

// ---- Masterpieces ----

test('Zu Beginn liegen drei Meisterwerke bereit, in kurzen Partien zwei, abschaltbar', () => {
    for (const scenario of SCENARIO_IDS) for (const length of LENGTH_IDS) {
        const state = start(5, { scenario, length, works: true })
        assert.equal(state.works.length, BALANCE.workCount[length])
        assert.equal(new Set(state.works.map(work => work.id)).size, state.works.length)
        for (const work of state.works) {
            assert.deepEqual([work.owner, work.turn], [null, null])
            assert.ok(!kindOf(work.id).scenarios || kindOf(work.id).scenarios.includes(scenario))
        }
        const plain = start(5, { scenario, length })
        assert.deepEqual([plain.works, plain.stack], [[], state.stack], 'der Schalter ändert den Stapel nicht')
    }
    const seen = new Set()
    for (let seed = 0; seed < 40; seed++) for (const work of start(seed, { scenario: 'kueste', works: true, length: 'mittel' }).works) seen.add(work.id)
    assert.equal(seen.size, 9, 'jedes kommt vor')
})

test('Kosten der Meisterwerke: alle gleich viele Rohstoffe, kurz weniger, Ereignisse gelten, Landmarken nicht', () => {
    const sum = list => list.reduce((total, amount) => total + amount, 0)
    const price = sum(N.dom.cost)
    for (const id of ALL) {
        assert.equal(sum(N[id].cost), price, id)
        assert.equal(sum(numbersOf(id, 'kurz').cost), price - BALANCE.short.workDiscount, id)
        assert.equal(numbersOf(id, 'kurz').points, N[id].points)
    }
    assert.deepEqual(option(site('bergruine'), 'bergfeste').cost, N.bergfeste.cost, 'die Burgruine hilft der Bergfeste nicht')
    const more = (event, i, by) => assert.deepEqual(option(site('marktplatz', { event }), 'dom').cost, N.dom.cost.map((amount, at) => at === i ? amount + by : amount), event)
    more('duerre', 2, 1); more('winter', 0, 1); more('fruehling', 0, -1)
    const flood = site('flussweg', { event: 'flut' })
    assert.match(option(flood, 'dom').reason, /^Überschwemmung/)
    assert.equal(apply(flood, build('dom')).ok, false)
    assert.deepEqual(option(site('burgweg', { scenario: 'alpen' }), 'bergfeste').cost, N.bergfeste.cost, 'der Nachlass der Alpen gilt nur für Burgen')
    assert.deepEqual(option(site('burgweg', { gifts: true, characters: ['kunigunde', 'jakob'] }), 'bergfeste').cost, N.bergfeste.cost)
})

test('Boden jedes Meisterwerks auf allen Plättchen', () => {
    const count = (edges, letters) => [...edges].filter(edge => letters.includes(edge)).length, meadow = edges => count(edges, 'WS') > 0
    const allowed = {
        dom: meadow, universitaet: meadow, rathaus: meadow, messe: edges => count(edges, 'S') > 0, leuchtturm: edges => count(edges, 'M') > 0, bergfeste: edges => count(edges, 'B') > 0,
        jagdschloss: edges => count(edges, 'F') > 0, zehntscheune: edges => count(edges, 'W') >= 2, muenze: edges => edges !== 'MMMM'
    }
    assert.deepEqual(Object.keys(allowed).sort(), ALL.slice().sort())
    for (const tile of TILES) {
        const state = site(tile.id)
        for (const id of ALL) {
            const shown = option(state, id), good = allowed[id](tile.edges)
            assert.deepEqual([shown.work, shown.reason === '', shown.landmark, shown.points], [true, good, false, N[id].points], id + ' auf ' + tile.id)
            assert.equal(apply(state, build(id)).ok, good)
        }
    }
})

test('Ein Meisterwerk gibt es nur einmal, es ersetzt nie ein Gebäude', () => {
    const state = site('marktplatz', {}, [['kornfeld', 8, 8, 0], ['kornfeld', 7, 8, 0, 'dorf', 0]]), built = apply(state, build('dom'))
    assert.deepEqual(lines(built, 'bauen'), [[0, N.dom.points]])
    const [wood, stone, food, gold] = N.dom.cost
    assert.equal(text(built, 'bauen'), `Der Dom bringt ${N.dom.points} Punkte und kostet ${wood} Holz, ${stone} Stein, ${food} Nahrung und ${gold} Gold.`)
    assert.deepEqual([built.state.players[0].tally.werke, built.state.players[0].tally.gebaeude, built.state.players[0].tally.landmarken], [N.dom.points, 0, 0])
    assert.deepEqual(built.state.works.find(work => work.id === 'dom'), { id: 'dom', owner: 0, turn: 0 })
    assert.deepEqual(state.works.find(work => work.id === 'dom'), { id: 'dom', owner: null, turn: null })
    const next = freeze({ ...copy(built.state), current: 1, used: { hold: false, swap: false, fair: false, builds: 0 } })
    assert.equal(apply(next, build('dom', 8, 8)).error, 'Der Dom steht schon.')
    assert.ok(!openKinds(next).some(kind => kind.id === 'dom') && !option(next, 'dom', 8, 8))
    assert.equal(apply(next, build('rathaus', 7, 8)).error, 'Hier steht schon ein Gebäude.')
    assert.equal(apply(site('marktplatz', {}, [], ['messe']), build('dom')).error, 'Der Dom gehört nicht zu dieser Partie.')
    assert.equal(sites(state).find(entry => entry.x === 7 && entry.y === 7).options.length, BUILDINGS.length - 1 + 9)
    assert.deepEqual([canAfford(state, 1, 'dom'), canAfford(site('kornfeld', { goods: [[9, 9, 9, 9], [9, 4, 9, 9]] }), 1, 'dom')], [true, false])
})

test('Dom: Ort an Strassen, jeder danach erfüllte Auftrag bringt mehr, auch im selben Zug', () => {
    const more = [['landstrasse', 6, 7, 1, 'dorf', 0], ['kornfeld', 2, 2, 0, 'burg', 1], ['kornfeld', 3, 2, 0, 'burg', 0]]
    const state = copy(site('strassenmarkt', { rounds: 15 }, more))
    state.tiles[0].rot = 1
    const built = apply(state, build('dom'))
    assert.deepEqual(lines(built, 'route'), [[0, value(2)]], 'der Dom übernimmt den Marktplatz')
    built.state.orders = [{ id: 'burgherr', done: [], rounds: [] }]
    built.state.setup.length = 'kurz'
    built.state.players[1].orders = [{ id: 'burgherr', done: false }]
    const done = apply(built.state, { type: 'ende' })
    assert.deepEqual(lines(done, 'dom'), [[0, N.dom.perOrder]], 'nur wer den Dom besitzt')
    assert.equal(done.state.players[0].tally.werke, N.dom.points + N.dom.perOrder)
    assert.equal(text(done, 'dom'), 'Der Dom bringt ' + N.dom.perOrder + ' Punkte für den Auftrag «Burgherr».')
})

test('Universität, Jagdschloss, Zehntscheune und Rathaus zählen am Schluss', () => {
    const finish = state => apply(freeze(last(state)), { type: 'ende' }), of = (answer, seat) => lines(answer, 'werk').filter(line => line[0] === seat).map(line => line[1])
    const own = [['kornfeld', 1, 1, 0, 'hof', 0], ['kornfeld', 3, 1, 0, 'hof', 0], ['kornfeld', 5, 1, 0, 'stadt', 0], ['kornfeld', 1, 3, 0, 'burg', 1], ['kornfeld', 3, 3, 0, 'muenze', 0]]
    assert.deepEqual(of(finish(site('kornfeld', {}, [...own, ['kornfeld', 8, 7, 0, 'universitaet', 0]])), 0), [2 * N.universitaet.perKind], 'zwei Arten, Meisterwerke zählen nicht')

    const forest = [['waldrand', 1, 1, 1, 'saegewerk', 0], ['waldstreifen', 2, 1, 1], ['waldstreifen', 3, 1, 1, 'saegewerk', 1], ['waldrand', 7, 5, 1, 'jagdschloss', 0]]
    assert.deepEqual(of(finish(site('kornfeld', {}, forest)), 0), [3 * N.jagdschloss.perTile], 'Gleichstand genügt')
    forest[2][4] = 'stadt'
    assert.deepEqual(of(finish(site('kornfeld', {}, forest)), 0), [N.jagdschloss.perTile], 'sonst zählt nur der eigene Wald')
    const huge = Array.from({ length: 10 }, (_, x) => ['waldstreifen', x, 1, 1, x ? null : 'jagdschloss', 0])
    assert.deepEqual(of(finish(site('kornfeld', {}, huge)), 0), [N.jagdschloss.cap])

    const barn = goods => finish(site('kornfeld', { goods: [goods, [0, 0, 0, 0]] }, [['kornfeld', 1, 1, 0, 'zehntscheune', 0]]))
    const plain = barn([3, 3, 3, 3])
    assert.deepEqual([of(plain, 0), plain.state.players[0].tally.vorrat], [[4], 4], 'der Vorrat zählt doppelt')
    assert.deepEqual(of(barn([9, 9, 9, 3]), 0), [N.zehntscheune.cap - 10], 'zusammen höchstens ' + N.zehntscheune.cap)
    assert.deepEqual(of(barn([14, 14, 14, 14]), 0), [], 'nie weniger als der gewöhnliche Vorrat')

    const near = [['kornfeld', 1, 1, 0, 'rathaus', 0], ['kornfeld', 2, 2, 0, 'hof', 0], ['kornfeld', 1, 2, 0, 'dom', 0], ['kornfeld', 2, 1, 0, 'hof', 1], ['kornfeld', 3, 1, 0, 'hof', 0]]
    assert.deepEqual(of(finish(site('kornfeld', {}, near)), 0), [2 * N.rathaus.perNeighbour], 'eigene Gebäude auf den acht Feldern, auch Meisterwerke')
})

test('Messehalle: Bank 2 gegen 1 und mehr Punkte auf jeder eigenen neuen Route', () => {
    const state = copy(site('landstrasse', {}, [road(6, 'dorf', 0), road(8, 'dorf', 1)]))
    state.tiles[0].rot = 1
    const built = apply(state, build('messe')), extra = N.messe.perRoute
    assert.deepEqual(lines(built, 'route').sort(), [[0, half(2) + extra], [0, value(2) + extra], [1, half(2)]].sort(), 'auch die durch den Bau entstandenen')
    assert.match(text(built, 'route'), /davon 1 für das Meisterwerk\.$/)
    assert.deepEqual([bankRates(state), bankRates(built.state)], [[3, 3, 3, 3], [2, 2, 2, 2]])
    assert.equal(built.state.players[0].tally.werke, N.messe.points, 'Zuschläge auf Routen stehen bei den Handelsrouten')
})

test('Leuchtturm: nur Wasserrouten, die Strasse einer Anlegestelle bleibt neutral', () => {
    const state = site('hafenweg', {}, [['seeufer', 7, 6, 2, 'hafen', 1], ['landstrasse', 7, 8, 0, 'dorf', 0]])
    const built = apply(state, build('leuchtturm')), board = createBoard(built.state.tiles), cell = 7 * 15 + 7
    assert.deepEqual([placeOwner(board, cell, true), placeOwner(board, cell, false)], [0, NEUTRAL])
    assert.deepEqual(built.state.routes.map(route => [route.kind, route.players, route.points]), [['wasser', [1, 0], [half(2), half(2) + N.leuchtturm.perRoute]], ['strasse', [0], [half(2)]]].sort((a, b) => a[0] < b[0] ? -1 : 1))
    // Cathedral on a landing stage: the road belongs to it, the water stays neutral. A mint leaves both neutral.
    for (const [id, onRoad] of [['dom', 0], ['muenze', NEUTRAL]]) {
        const other = createBoard(must(state, build(id)).tiles)
        assert.deepEqual([placeOwner(other, cell, false), placeOwner(other, cell, true)], [onRoad, NEUTRAL], id)
    }
})

test('Bergfeste: Einfluss auf den acht Nachbarfeldern, stärker als eine Burg', () => {
    const forest = [['waldrand', 8, 8, 1, 'burg', 1], ['waldstreifen', 9, 8, 1], ['kornfeld', 12, 7, 0]], state = site('huegel', {}, forest), built = must(state, build('bergfeste'))
    assert.ok(N.bergfeste.influence > N.burg.influence)
    const close = layTile(laying(built, { current: 0 }), 'waldrand', 10, 8, 3)
    assert.deepEqual(lines(close, 'gebiet'), [[0, 3 * BALANCE.areaPoints]])
    const board = createBoard(built.tiles)
    assert.deepEqual(board.reach.slice().sort(), [7 * 15 + 7, 8 * 15 + 8])
})

test('Zehntscheune und Münzstätte: Lager, Lieferung, Gold 1 gegen 1', () => {
    const more = [['kornfeld', 1, 1, 0, 'zehntscheune', 0], ['kornfeld', 3, 1, 0, 'muenze', 1]], state = site('kornfeld', { goods: [[9, 9, 9, 9], [0, 0, 0, 9]] }, more)
    assert.deepEqual([storeLimitOf(state, 0), storeLimitOf(state, 1)], [N.zehntscheune.store, BALANCE.storeLimit])
    assert.ok(apply(freeze({ ...copy(state), players: state.players.map(player => ({ ...player, goods: [9, 9, 9, 13] })) }), { type: 'tauschen', give: 'holz', take: 'gold' }).ok)
    assert.deepEqual([income(state, 0), income(state, 1)], [[0, 0, 0, 0], [0, 0, 0, 2]])
    const other = freeze({ ...copy(state), current: 1 })
    assert.deepEqual(bankRates(other), [3, 3, 3, 1])
    assert.deepEqual(must(other, { type: 'tauschen', give: 'gold', take: 'holz', times: 4 }).players[1].goods, [4, 0, 0, 5])
    assert.deepEqual(tradePlan(other, [1, 1, 0, 2]), { gives: [0, 0, 0, 2], gets: [1, 1, 0, 0], actions: [{ type: 'tauschen', give: 'gold', take: 'holz', times: 1 }, { type: 'tauschen', give: 'gold', take: 'stein', times: 1 }] })
    const full = apply(freeze({ ...copy(state), current: 1, players: state.players.map(player => ({ ...player, goods: [0, 0, 0, 8] })) }), { type: 'ende' })
    assert.deepEqual(full.items.filter(item => item.kind === 'verfall').map(item => [item.player, item.lost, item.text]), [[1, [0, 0, 0, 1], 'Lager voll: 1 Gold verfällt.']])
})

test('Meisterwerke zählen bei Aufträgen nur, wo es gesagt ist', () => {
    const state = site('kornfeld', {}, [['weiler', 1, 1, 0, 'dom', 0], ['kornfeld', 2, 1, 0, 'rathaus', 0], ['kornfeld', 3, 1, 0, 'hof', 0], ['huegel', 9, 1, 0, 'bergfeste', 0]]), have = id => orderProgress(id, state, 0).have
    assert.deepEqual(['nachbarn', 'haeuserzeile', 'weitsicht', 'bauherr', 'vielfalt', 'burgherr', 'schutzherr', 'siedler'].map(have), [3, 3, 8, 4, 1, 0, 0, 0])
})

// ---- Gifts ----

const gifted = (character, id = 'kornfeld', change = {}, more = []) => site(id, { gifts: true, characters: [character, 'jakob', 'adelheid'].filter((one, i, all) => all.indexOf(one) === i), ...change }, more)

test('Jede Figur hat eine Gabe, ohne Schalter hat keine eine Wirkung', () => {
    assert.deepEqual(GIFTS.map(gift => gift.id).sort(), CHARACTERS.map(character => character.id).sort())
    for (const { id } of CHARACTERS) {
        assert.equal(giftOf(gifted(id), 0).id, id)
        assert.equal(giftOf(site('kornfeld', { characters: [id, 'jakob' === id ? 'vreni' : 'jakob'] }), 0).id, null)
        assert.match(GIFTS.find(gift => gift.id === id).text, /^[A-ZÄÖÜ][^!ß]+\.$/)
    }
})

test('Kunigunde und Konrad bauen günstiger, nie unter 0, die Landmarke kommt danach', () => {
    const less = (cost, minus) => cost.map((amount, i) => Math.max(0, amount - minus[i])), castle = BALANCE.gifts.kunigunde.cheaper.burg
    assert.deepEqual(option(gifted('kunigunde'), 'burg').cost, less(N.burg.cost, castle))
    assert.deepEqual(option(gifted('kunigunde'), 'dorf').cost, N.dorf.cost)
    assert.deepEqual(option(gifted('kunigunde', 'kornfeld', { event: 'winter', scenario: 'alpen' }), 'burg').cost, less(less(N.burg.cost.map((amount, i) => amount + (i === 0 ? 1 : 0)), [0, 1, 0, 0]), castle))
    const ruin = less(N.burg.cost, castle)
    for (let n = 0; n < BALANCE.landmarkDiscount; n++) ruin[ruin.indexOf(Math.max(...ruin))]--
    assert.deepEqual(option(gifted('kunigunde', 'bergruine'), 'burg').cost, ruin)
    assert.deepEqual(option(gifted('konrad', 'kornfeld', {}, [['kornfeld', 1, 1, 0, 'dorf', 0]]), 'stadt', 1, 1).cost, less(N.stadt.cost, BALANCE.gifts.konrad.cheaper.stadt))
})

test('Konrad baut auch zwei Felder weit in gerader Linie, auch Meisterwerke', () => {
    const more = [['kornfeld', 8, 7, 0], ['kornfeld', 9, 7, 0], ['kornfeld', 10, 7, 0], ['kornfeld', 8, 8, 0], ['kornfeld', 9, 8, 0], ['kornfeld', 7, 5, 0]]
    const own = gifted('konrad', 'kornfeld', {}, more), other = gifted('vreni', 'kornfeld', {}, more)
    for (const [x, y, far] of [[9, 7, true], [7, 5, true], [10, 7, false], [9, 8, false]]) for (const id of ['hof', 'dom']) {
        assert.equal(apply(own, build(id, x, y)).ok, far, id + ' auf ' + x + ',' + y)
        assert.equal(apply(other, build(id, x, y)).ok, false)
        assert.equal(!!option(own, id, x, y), far)
    }
})

test('Jakob tauscht einmal je Zug 1 gegen 1', () => {
    const state = gifted('jakob', 'kornfeld', { goods: [[4, 0, 0, 2]] })
    assert.deepEqual([bankRates(state), bankRate(state, 'holz')], [[1, 1, 1, 1], 1])
    const once = must(state, { type: 'tauschen', give: 'gold', take: 'stein' })
    assert.deepEqual([once.players[0].goods, once.used.fair, bankRate(once, 'holz')], [[4, 1, 0, 1], true, 3])
    assert.deepEqual(must(state, { type: 'tauschen', give: 'holz', take: 'stein', times: 2 }).players[0].goods, [0, 2, 0, 2], 'der erste zu 1, der zweite zu 3')
    assert.equal(apply(once, { type: 'tauschen', give: 'gold', take: 'stein' }).ok, false)
    const next = must(once, { type: 'ende' })
    assert.equal(next.used.fair, false)
    // Which resource gets the cheap trade decides here whether it is enough.
    const tight = gifted('jakob', 'kornfeld', { goods: [[3, 0, 0, 1]] })
    assert.deepEqual(tradePlan(tight, [0, 2, 0, 0]).gives, [3, 0, 0, 1])
    const reached = must(must(tight, tradePlan(tight, [0, 2, 0, 0]).actions[0]), tradePlan(tight, [0, 2, 0, 0]).actions[1])
    assert.deepEqual(reached.players[0].goods, [0, 2, 0, 0])
    assert.equal(tradePlan(site('kornfeld', { goods: [[3, 0, 0, 1]] }), [0, 2, 0, 0]), null, 'ohne Gabe reicht es nicht')
    // With the mint, the cheap trade is kept when giving gold.
    assert.equal(must(gifted('jakob', 'kornfeld', { goods: [[4, 0, 0, 2]] }, [['kornfeld', 1, 1, 0, 'muenze', 0]]), { type: 'tauschen', give: 'gold', take: 'stein' }).used.fair, false)
})

test('Der Tauschplan findet jede Möglichkeit und gibt am wenigsten her', () => {
    for (let n = 0; n < 40; n++) {
        const goods = [n % 7, (n * 3) % 5, (n * 5) % 8, (n * 7) % 4], state = gifted('jakob', 'landstrasse', { goods: [goods] }, n % 2 ? [['kornfeld', 1, 1, 0, 'muenze', 0]] : [])
        const rates = n % 2 ? [3, 3, 3, 1] : [3, 3, 3, 3]
        for (const { cost, building } of buildOptions(state)) {
            let best = Infinity
            const seen = new Map(), search = (own, fair, spent) => {
                if (spent >= best || (seen.get(own + '/' + fair) || Infinity) <= spent) return
                seen.set(own + '/' + fair, spent)
                if (cost.every((amount, i) => own[i] >= amount)) { best = spent; return }
                for (let give = 0; give < 4; give++) for (let take = 0; take < 4; take++) {
                    const price = fair && rates[give] > 1 ? 1 : rates[give]
                    if (give !== take && own[give] >= price && own[take] < cost[take]) search(own.map((amount, i) => amount - (i === give ? price : 0) + (i === take ? 1 : 0)), fair && rates[give] === 1, spent + price)
                }
            }
            search(goods, true, 0)
            const plan = tradePlan(state, cost)
            assert.equal(plan === null, best === Infinity, goods + ' für ' + building)
            if (plan) assert.equal(plan.gives.reduce((sum, amount) => sum + amount, 0), best, goods + ' für ' + building)
        }
    }
})

test('Adelheid hat einen eigenen Auftrag mehr, Vrenis Höfe liefern in jeder zweiten Runde doppelt', () => {
    for (const length of LENGTH_IDS) {
        const counts = start(3, { length, players: 4, gifts: true }).players.map(player => player.orders.length), plain = BALANCE.ownOrders[length]
        assert.deepEqual(counts, [plain, plain, plain + 1, plain])
    }
    const farms = [['kornfeld', 1, 1, 0, 'hof', 0], ['kornfeld', 3, 1, 0, 'hof', 0], ['kornfeld', 5, 1, 0, 'hof', 1], ['flusslauf', 1, 5, 0, 'hafen', 0]]
    for (let round = 1; round <= 6; round++) {
        const state = freeze({ ...copy(gifted('vreni', 'kornfeld', { goods: [[0, 0, 0, 0]] }, farms)), round }), food = round % BALANCE.gifts.vreni.every ? 3 : 5
        assert.deepEqual([income(state, 0), income(state, 1), income(site('kornfeld', { round }, farms), 0)], [[0, 0, food, 0], [0, 0, 1, 0], [0, 0, 3, 0]])
        // What the display promises, preview and end of turn deliver in the same round.
        for (const answer of [preview(state, { type: 'ende' }), apply(state, { type: 'ende' })]) assert.deepEqual(answer.items.find(item => item.kind === 'lieferung').goods, [0, 0, food, 0])
    }
    assert.equal(GIFTS.find(gift => gift.id === 'vreni').text, 'In jeder zweiten Runde liefern deine Bauernhöfe 2 Nahrung statt 1.')
})

test('Wendel legt kostenlos neu aus und darf im selben Zug merken, in beliebiger Folge', () => {
    const begin = (gifts, gold) => { const state = copy(start(4, { gifts, characters: ['wendel', 'jakob'] })); state.players[0].goods[3] = gold; return freeze(state) }
    const own = begin(true, 0)
    assert.deepEqual([swapCostOf(own, 0), swapCostOf(own, 1), swapCostOf(begin(false, 0), 0)], [0, BALANCE.swapCost, BALANCE.swapCost])
    for (const [first, second] of [[{ type: 'merken', slot: 1 }, { type: 'auslage' }], [{ type: 'auslage' }, { type: 'merken', slot: 1 }]]) {
        const once = must(own, first), twice = must(once, second)
        assert.deepEqual(twice.used, { hold: true, swap: true, fair: false, builds: 0 })
        assert.equal(twice.players[0].goods[3], 0)
        assert.ok(readState(copy(twice)))
        for (const again of [first, second]) assert.equal(apply(twice, again).ok, false)
        assert.ok(whyNotHold(twice) && whyNotSwap(twice))
    }
    const other = must(begin(false, 5), { type: 'merken', slot: 1 })
    assert.equal(apply(other, { type: 'auslage' }).error, 'Du hast in diesem Zug schon ein Plättchen gemerkt.')
    assert.equal(apply(must(begin(false, 5), { type: 'auslage' }), { type: 'merken', slot: 0 }).error, 'Du hast in diesem Zug schon neu ausgelegt.')
    assert.equal(whyNotSwap(begin(false, 0)), 'Dir fehlt Gold für eine neue Auslage.')
})

// ---- Events and scenarios ----

test('Dürre, Winter und Frühling ändern die Kosten jedes Gebäudes, auch des Ausbaus', () => {
    for (const [event, change] of [['duerre', [0, 0, 1, 0]], ['winter', [1, 0, 0, 0]], ['fruehling', [-1, 0, 0, 0]]]) {
        const village = [['kornfeld', 1, 1, 0, 'dorf', 0]], state = site('kornfeld', { event }, village), plain = site('kornfeld', {}, village)
        for (const entry of buildOptions(state)) assert.deepEqual(entry.cost, option(plain, entry.building, entry.x, entry.y).cost.map((amount, i) => Math.max(0, amount + change[i])), event + ' ' + entry.building)
    }
})

test('Reiche Ernte, Rohstofffund und Pilgerzug bringen beim Legen mehr', () => {
    const lay = (event, id, x = 8, rot = 0, first = 'kornfeld') => layTile(laying(site(first, { event, goods: [[0, 0, 0, 0]] })), id, x, 7, rot), bonus = answer => answer.items.filter(item => item.kind === 'ertrag').map(item => [item.points || 0, item.goods])
    assert.deepEqual(bonus(lay('ernte', 'waldrand')), [[0, BALANCE.events.ernte.goods]])
    assert.deepEqual(bonus(lay('ernte', 'tiefwald', 8, 0, 'tiefwald')), [])
    assert.deepEqual(bonus(lay('fund', 'huegel')), [[0, BALANCE.events.fund.goods]])
    assert.deepEqual(bonus(lay('fund', 'waldrand')), [])
    const pilgrim = [[BALANCE.events.pilger.points, BALANCE.events.pilger.goods]]
    assert.deepEqual(bonus(lay('pilger', 'kloster')), pilgrim)
    assert.deepEqual(bonus(lay('pilger', 'kornfeld', 8, 0, 'kloster')), pilgrim)
    assert.deepEqual(bonus(lay('pilger', 'kornfeld')), [])
    assert.deepEqual(bonus(lay(null, 'kloster')), [])
    const corner = layTile(laying(site('kornfeld', { event: 'pilger', goods: [[0, 0, 0, 0]] }, [['kloster', 7, 8, 0], ['kloster', 9, 8, 0]])), 'kornfeld', 8, 7, 0)
    assert.deepEqual(lines(corner, 'ertrag'), [[0, BALANCE.events.pilger.points]], 'auch über Eck, aber nur einmal')
    assert.equal(text(corner, 'ertrag'), '«Pilgerzug» bringt 1 Punkt und 2 Gold.')
    assert.equal(corner.state.players[0].tally.landmarken, BALANCE.events.pilger.points)
})

test('Zuzug, Volksfest, Handelsboom und Markttag', () => {
    const village = [['kornfeld', 1, 1, 0, 'dorf', 0]], state = site('kornfeld', { event: 'zuzug' }, village), more = BALANCE.events.zuzug.points
    assert.deepEqual(lines(apply(state, build('dorf')), 'bauen'), [[0, N.dorf.points + more]])
    assert.deepEqual(lines(apply(state, build('stadt', 1, 1)), 'bauen'), [[0, N.stadt.points + more]])
    assert.deepEqual([option(state, 'hof').points, option(state, 'dom').points], [N.hof.points, N.dom.points])

    const fest = copy(site('kornfeld', { event: 'fest' }, [['kornfeld', 1, 1, 0, 'burg', 1], ['kornfeld', 3, 1, 0, 'burg', 1], ['kornfeld', 5, 1, 0, 'stadt', 0]]))
    fest.players[1].orders = [{ id: 'burgherr', done: false }]
    fest.orders = [{ id: 'stadtherr', done: [], rounds: [] }]
    const party = apply(freeze(fest), { type: 'ende' }), bonus = BALANCE.events.fest.order
    assert.deepEqual(lines(party, 'auftrag'), [[0, BALANCE.orderFirst + bonus], [1, BALANCE.orderOwn + bonus]], 'auch im Zug einer anderen Person')
    assert.ok(text(party, 'auftrag').endsWith(', davon ' + bonus + ' für das Volksfest.'))

    const fair = copy(site('landstrasse', { event: 'handel' }, [road(6, 'dorf', 0), road(8, 'dorf', 1)]))
    fair.tiles.shift()
    assert.deepEqual(lines(layTile(laying(fair), 'landstrasse', 7, 7, 1), 'route'), [0, 1].map(seat => [seat, half(3) + BALANCE.events.handel.route]))
    assert.deepEqual([bankRates(site('kornfeld', { event: 'markt' })), bankRates(site('kornfeld', { event: 'markt' }, [['landstrasse', 1, 1, 0, 'handelsposten', 0]]))], [[2, 2, 2, 2], [1, 1, 1, 1]])
})

test('Zimmerleute: zweimal bauen, ein neues Dorf wird nicht im selben Zug zur Stadt', () => {
    const state = site('kornfeld', { event: 'zimmerleute' }, [['kornfeld', 8, 7, 0], ['kornfeld', 6, 7, 0], ['kornfeld', 1, 1, 0, 'dorf', 0]])
    assert.equal(buildsLeft(state), 2)
    const once = must(state, build('dorf'))
    assert.deepEqual([buildsLeft(once), once.used.builds], [1, 1])
    assert.equal(apply(once, build('stadt')).error, 'Dieses Dorf steht erst seit diesem Zug.')
    assert.equal(option(once, 'stadt').reason, 'Dieses Dorf steht erst seit diesem Zug.')
    const twice = must(once, build('hof', 8, 7))
    assert.deepEqual([buildsLeft(twice), buildOptions(twice)], [0, []])
    assert.equal(apply(twice, build('hof', 6, 7)).error, 'Du hast in diesem Zug schon gebaut.')
    assert.ok(apply(once, build('stadt', 1, 1)).ok || once.players[0].goods.some((amount, i) => amount < N.stadt.cost[i]))
    const second = must(twice, { type: 'ende' })
    assert.equal(buildsLeft({ ...second, phase: 'bauen' }), 2, 'gilt die ganze Runde')
    const next = must({ ...copy(second), phase: 'bauen', placed: { x: 7, y: 7 } }, { type: 'ende' })
    assert.deepEqual([next.round, next.event, buildsLeft({ ...next, phase: 'bauen' })], [2, null, 1])
})

test('Das angekündigte Ereignis tritt ein, auch wenn es heute anders ausgelost würde', () => {
    const state = copy(start(9, { length: 'mittel', players: 2 }))
    Object.assign(state, { turn: 3, round: 2, current: 1, nextEvent: 'markt', phase: 'bauen', placed: { x: 7, y: 7 } })
    assert.equal(must(freeze(state), { type: 'ende' }).event, 'markt')
})

test('Salzstrasse und Dunkler Forst', () => {
    const long = [road(4, 'dorf', 0), road(5), road(6)], rule = BALANCE.scenarios
    const make = (scenario, from) => { const state = copy(site('landstrasse', { scenario }, long.slice(from).concat([road(8, 'dorf', 1)]))); state.tiles[0].rot = 1; state.tiles.shift(); return lines(layTile(laying(state), 'landstrasse', 7, 7, 1), 'route') }
    assert.deepEqual(make('salz', 0), [[0, half(5) + rule.salz.route.points], [1, half(5) + rule.salz.route.points]])
    assert.deepEqual(make('koenigreich', 0), [[0, half(5)], [1, half(5)]])
    const short = copy(site('landstrasse', { scenario: 'salz' }, [road(6, 'dorf', 0), road(8, 'dorf', 0)]))
    short.tiles.shift()
    assert.deepEqual(lines(layTile(laying(short), 'landstrasse', 7, 7, 1), 'route'), [[0, value(3)]], 'erst ab ' + rule.salz.route.from + ' Plättchen')

    const close = (scenario, edge, middle) => { const state = copy(site('kornfeld', { scenario }, [[edge, 5, 5, 1], [edge, 7, 5, 3]])); return lines(layTile(laying(state), middle, 6, 5, 1), 'schliessen') }
    assert.deepEqual(close('forst', 'waldrand', 'waldstreifen'), [[0, rule.forst.close.F]])
    assert.deepEqual(close('forst', 'huegel', 'bergkamm'), [[0, BALANCE.areaClose]], 'gilt nur für Wälder')
    assert.deepEqual(close('koenigreich', 'waldrand', 'waldstreifen'), [[0, BALANCE.areaClose]])
})

test('Räumliche Aufträge: Marktweg, Gute Augen, Grenzstreit', () => {
    const state = site('landstrasse', {}, [['strassenmarkt', 7, 6, 0], ['landstrasse', 7, 8, 0, 'dorf', 0], ['landstrasse', 7, 9, 0, 'dorf', 1], ['landstrasse', 1, 1, 0, 'dorf', 0]])
    assert.deepEqual([orderProgress('marktweg', state, 0).have, orderProgress('marktweg', state, 1).have], [3, 3])
    assert.equal(orderProgress('marktweg', site('landstrasse', {}, [['strassenmarkt', 7, 6, 0]]), 0).have, 0, 'ohne eigenen Ort zählt eine Strasse nicht')

    const ring = laying(site('kornfeld', {}, [['kornfeld', 8, 8, 0], ['kornfeld', 9, 7, 0], ['kornfeld', 9, 6, 0]]))
    const snug = layTile(ring, 'kornfeld', 8, 7, 0).state
    assert.equal(orderProgress('genauigkeit', snug, 0).have, 1)
    const after = layTile(laying(snug, { turn: 1, current: 1 }), 'kornfeld', 8, 6, 0).state
    assert.deepEqual([orderProgress('genauigkeit', after, 0).have, orderProgress('genauigkeit', after, 1).have], [1, 0], 'es zählt der Moment des Legens')

    const foreign = laying(site('kornfeld', {}, [['waldrand', 5, 5, 1, 'saegewerk', 1], ['waldrand', 7, 5, 3]]))
    const closed = layTile(foreign, 'waldstreifen', 6, 5, 1)
    assert.deepEqual([lines(closed, 'gebiet'), lines(closed, 'schliessen')], [[[1, 3 * BALANCE.areaPoints]], [[0, BALANCE.areaClose]]])
    assert.deepEqual([0, 1].map(seat => [orderProgress('grenzstreit', closed.state, seat).have, orderProgress('grenzstein', closed.state, seat).have]), [[1, 0], [0, 1]])
})

// ---- Chapters ----

const CHAPTER = {
    id: 'probe', setup: { scenario: 'fluss', length: 'kurz', works: true }, players: [{ kind: 'mensch' }, { kind: 'computer' }],
    limits: { rounds: 6, common: 1, own: 1, buildings: ['hof', 'saegewerk', 'hafen'], works: ['dom'], goods: [9, 5, 4, 3] }
}
function withChapter(chapter, work) { CHAPTERS.push(chapter); try { work() } finally { CHAPTERS.pop() } }

test('Ein Kapitel bestimmt Runden, Aufträge, Gebäude, Vorrat und Meisterwerke', () => {
    assert.deepEqual([chapterById('probe'), limitsOf({ chapter: 'probe' }), limitsOf({ chapter: null })], [null, {}, {}])
    withChapter(CHAPTER, () => {
        const state = start(3, { scenario: 'fluss', length: 'kurz', events: false, works: true, chapter: 'probe' })
        assert.deepEqual([state.setup.chapter, state.rounds, state.stack.length + 3], ['probe', 6, 6 * 2 + BALANCE.spareTiles + 2])
        assert.deepEqual([state.orders.length, state.players.map(player => player.orders.length)], [1, [1, 1]])
        assert.deepEqual(state.works, [{ id: 'dom', owner: null, turn: null }])
        assert.deepEqual(state.players.map(player => player.goods), [0, 1].map(seat => CHAPTER.limits.goods.map((amount, i) => Math.min(BALANCE.storeLimit, amount + BALANCE.seatBonus[seat][i]))))
        assert.deepEqual(openKinds(state).map(kind => kind.id), ['hof', 'saegewerk', 'hafen', 'dom'])
        const kinds = new Set()
        const end = playOut(state, 4, (before, action, answer) => {
            assert.deepEqual(readState(copy(answer.state)), answer.state)
            for (const entry of buildOptions(answer.state)) assert.ok(['hof', 'saegewerk', 'hafen', 'dom'].includes(entry.building))
            if (action.type === 'bauen') kinds.add(action.building)
            if (before.phase === 'bauen' && !before.used.builds) assert.equal(apply(before, build('dorf', before.placed.x, before.placed.y)).error, 'Das Dorf gehört nicht zu dieser Partie.')
        })
        assert.ok(end.turn === 12 && kinds.size > 0)
        // If the chapter does not fit landscape, length, switches or seats, it remains a free game.
        for (const change of [raw => { raw.setup.scenario = 'alpen' }, raw => { raw.setup.length = 'mittel' }, raw => { raw.setup.gifts = true }, raw => { raw.setup.chapter = 'anderes' }, raw => { raw.setup.chapter = 7 }, raw => { raw.players[1].kind = 'mensch'; raw.players[1].level = null }]) {
            const raw = copy(state)
            change(raw)
            assert.equal(readState(raw).setup.chapter, null)
        }
        const saved = copy(state)
        CHAPTERS.pop()
        assert.equal(readState(saved).setup.chapter, null, 'das Kapitel gibt es nicht mehr')
        CHAPTERS.push(CHAPTER)
    })
    withChapter({ ...CHAPTER, limits: { orders: false } }, () => {
        const state = start(3, { scenario: 'fluss', length: 'kurz', events: false, works: true, chapter: 'probe' })
        assert.deepEqual([state.orders, state.players.map(player => player.orders), state.rounds, state.works.length], [[], [[], []], BALANCE.rounds.kurz, 2])
        assert.equal(playOut(state, 1).phase, 'ende')
    })
})

test('Tag der Karte: gültig bleibt er, sonst wird er gelöscht', () => {
    const state = start(3, { day: '2026-12-28' })
    assert.equal(readState(copy(state)).setup.day, '2026-12-28')
    for (const day of ['2026-13-01', '28.12.2026', 5, '', {}, undefined]) assert.equal(readState({ ...copy(state), setup: { ...state.setup, day } }).setup.day, null)
})

// ---- Damaged saves ----

test('Meisterwerke, zwei Bauten und Lager werden beim Lesen geprüft', () => {
    // A real game in which a masterpiece stands and someone has built twice under carpenters
    let built = null, double = null, barn = null
    for (let seed = 0; seed < 60 && !(built && double && barn); seed++) playOut(start(seed, { scenario: 'koenigreich', length: 'mittel', players: 3, works: true }), seed, (before, action, answer) => {
        const { state } = answer
        if (!built && state.works.some(work => work.owner !== null) && state.phase === 'legen') built = copy(state)
        if (!double && before.used.builds === 1 && state.used.builds === 2) double = copy(state)
        if (!barn && state.works.some(work => work.id === 'zehntscheune' && work.owner !== null) && state.players.some(player => player.goods.some(amount => amount > BALANCE.storeLimit))) barn = copy(state)
    })
    assert.ok(built && double && barn)
    for (const state of [built, double, barn]) assert.deepEqual(readState(copy(state)), state)
    const spoiled = (state, change) => { const raw = copy(state); change(raw); return readState(raw) }
    const isBuilt = raw => raw.works.find(work => work.owner !== null)
    for (const change of [
        raw => { isBuilt(raw).owner = (isBuilt(raw).owner + 1) % 3 }, raw => { isBuilt(raw).turn-- }, raw => { Object.assign(isBuilt(raw), { owner: null, turn: null }) }, raw => { raw.works = raw.works.filter(work => work.owner === null) },
        raw => { raw.works.push(raw.works[0]) }, raw => { raw.works[0].id = 'hof' }, raw => { raw.works[0].id = 'constructor' }, raw => { raw.works.find(work => work.owner === null).owner = 0 }, raw => { raw.setup.works = false }, raw => { delete raw.works },
        raw => { raw.tiles.find(entry => entry.building && entry.building.kind === 'hof').building.kind = isBuilt(raw).id }
    ]) assert.equal(spoiled(built, change), null, String(change))
    assert.equal(spoiled(double, raw => { raw.setup.events = false; raw.event = raw.nextEvent = null }), null, 'ohne Ereignisse gibt es keine Zimmerleute')
    assert.equal(spoiled(double, raw => { raw.used.builds = 1 }), null)
    assert.equal(spoiled(barn, raw => { raw.players.find(player => player.goods.some(amount => amount > 9)).goods[0] = N.zehntscheune.store + 1 }), null)
    assert.equal(spoiled(barn, raw => { const poor = raw.players.findIndex((_, seat) => raw.works.find(work => work.id === 'zehntscheune').owner !== seat); raw.players[poor].goods[0] = 10 }), null, 'ohne Scheune bleibt es bei 9')
})

// ---- Referee ----

// Calculates from the state before and the action what each player must receive: { tally, goods } per seat.
// Knows the rules only from structure and expansion, uses nothing from rules except BALANCE and the tiles.
function referee(before, action, after) {
    const count = before.players.length, seat = before.current, own = (state, player) => state.tiles.filter(entry => entry.building && entry.building.owner === player), has = (state, player, id) => own(state, player).some(entry => entry.building.kind === id)
    const expected = before.players.map(player => ({ tally: { ...player.tally }, goods: player.goods.slice() })), gift = player => before.setup.gifts ? before.players[player].character : ''
    const limit = player => has(after, player, 'zehntscheune') ? N.zehntscheune.store : BALANCE.storeLimit
    const points = (player, rubric, amount) => { expected[player].tally[rubric] += amount }
    const goods = (player, amounts) => amounts.forEach((amount, i) => { expected[player].goods[i] = Math.min(limit(player), expected[player].goods[i] + amount) })
    const grid = gridOf(after.tiles), around = entry => after.tiles.filter(other => other !== entry && Math.abs(other.x - entry.x) <= 1 && Math.abs(other.y - entry.y) <= 1)
    const routes = () => {
        const paid = new Set(before.routes.flatMap(route => route.players.map(player => [route.kind, route.a, route.b, player].join())))
        // There are no unscored pairs already connected before building, so comparing with the scored ones is enough.
        for (const route of modelRoutes(grid)) for (const owner of route.owners) if (!paid.has([route.kind, route.a, route.b, owner].join())) {
            points(owner, 'routen', modelRoutePoints(grid, before, route, owner))
            goods(owner, [0, 0, 0, BALANCE.routeGold])
        }
    }
    if (action.type === 'auslage') goods(seat, [0, 0, 0, gift(seat) === 'wendel' ? 0 : -BALANCE.swapCost])
    if (action.type === 'tauschen') {
        const give = RESOURCES.indexOf(action.give), take = RESOURCES.indexOf(action.take), change = [0, 0, 0, 0]
        let rate = ['handelsposten', 'hafen', 'messe'].some(id => has(before, seat, id)) ? 2 : 3
        if (before.event === 'markt') rate = Math.max(1, rate - 1)
        if (give === 3 && has(before, seat, 'muenze')) rate = 1
        for (let n = 0; n < (action.times || 1); n++) change[give] -= n === 0 && gift(seat) === 'jakob' && !before.used.fair ? 1 : rate
        change[take] = action.times || 1
        goods(seat, change)
    }
    if (action.type === 'legen') {
        const laid = after.tiles[after.tiles.length - 1], tile = TILES[laid.tile], edges = grid.get(at(laid.x, laid.y)).edges
        goods(seat, tile.gain)
        const touched = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([dx, dy], side) => edges[side] !== 'W' && grid.has(at(laid.x + dx, laid.y + dy))).length
        points(seat, 'landschaft', touched * BALANCE.touchPoints)
        if (before.event === 'ernte' && tile.edges.includes('W')) goods(seat, [0, 0, 2, 0])
        if (before.event === 'fund' && tile.edges.includes('B')) goods(seat, [0, 1, 0, 1])
        if (before.event === 'pilger' && [laid, ...around(laid)].some(entry => TILES[entry.tile].landmark === 'kloster')) { goods(seat, [0, 0, 0, 2]); points(seat, 'landmarken', 1) }
        routes()
        for (const region of modelRegions(grid)) {
            if (region.open || region.cells.length < BALANCE.areaMinimum || !region.cells.includes(at(laid.x, laid.y))) continue
            for (const gain of modelAreaGains(grid, region, count)) points(gain.player, 'gebiete', gain.points)
            points(seat, 'gebiete', modelClose(before, region))
        }
    }
    if (action.type === 'bauen') {
        const entry = after.tiles.find(one => one.x === action.x && one.y === action.y), id = action.building, landmark = TILES[entry.tile].landmark, short = before.setup.length === 'kurz', numbers = short && BALANCE.short.buildings[id] || N[id]
        const work = ALL.includes(id), cost = numbers.cost.slice(), scene = before.setup.scenario, less = amounts => amounts.forEach((amount, i) => { cost[i] = Math.max(0, cost[i] - amount) })
        const cheapen = times => { for (; times > 0; times--) { const most = cost.indexOf(Math.max(...cost)); if (cost[most]) cost[most]-- } }
        if (work && short) cheapen(BALANCE.short.workDiscount)
        if (before.event === 'duerre') cost[2]++
        if (before.event === 'winter') cost[0]++
        if (before.event === 'fruehling') less([1, 0, 0, 0])
        if (scene === 'alpen' && id === 'burg') less([0, 1, 0, 0])
        if (gift(seat) === 'kunigunde' && id === 'burg') less(BALANCE.gifts.kunigunde.cheaper.burg)
        if (gift(seat) === 'konrad' && id === 'stadt') less(BALANCE.gifts.konrad.cheaper.stadt)
        const fitting = landmark && LANDMARKS[landmark].building === id
        if (fitting) { cheapen(BALANCE.landmarkDiscount); points(seat, 'landmarken', BALANCE.landmarkPoints) }
        goods(seat, cost.map(amount => -amount))
        const settled = id === 'dorf' || id === 'stadt'
        points(seat, work ? 'werke' : 'gebaeude', numbers.points + (scene === 'fluss' && id === 'muehle' || scene === 'kueste' && id === 'hafen' || scene === 'inseln' && settled ? 1 : 0) + (before.event === 'zuzug' && settled ? 2 : 0))
        routes()
    }
    if (action.type === 'ende') {
        const delivery = [0, 0, 0, 0]
        for (const entry of own(before, seat)) {
            const kind = entry.building.kind
            if (kind === 'hof') delivery[2] += gift(seat) === 'vreni' && before.round % 2 === 0 ? 2 : 1
            if (kind === 'hafen') delivery[2]++
            if (kind === 'saegewerk') delivery[0]++
            if (kind === 'steinbruch') { delivery[1]++; if (TILES[entry.tile].landmark === 'bergwerk' && before.round % 2 === 0) delivery[3]++ }
            if (kind === 'handelsposten') delivery[3]++
            if (kind === 'muenze') delivery[3] += 2
        }
        goods(seat, delivery)
        const reward = (player, amount) => { points(player, 'auftraege', amount + (before.event === 'fest' ? BALANCE.events.fest.order : 0)); if (has(before, player, 'dom')) points(player, 'werke', N.dom.perOrder) }
        after.orders.forEach((order, i) => order.done.slice(before.orders[i].done.length).forEach(player => {
            assert.ok(orderProgress(order.id, { ...after, areas: after.areas.filter(area => !area.open), players: after.players.map((one, at) => ({ ...one, goods: expected[at].goods, tally: before.players[at].tally })) }, player).have >= 1)
            reward(player, order.rounds[0] === before.round ? BALANCE.orderFirst : BALANCE.orderLater)
        }))
        after.players.forEach((player, at) => player.orders.forEach((order, i) => { if (order.done && !before.players[at].orders[i].done) reward(at, BALANCE.orderOwn) }))
    }
    if (after.phase === 'ende') {
        const settled = new Set(before.areas.map(area => area.key)), keyOf = region => Math.min(...region.cells.flatMap(key => { const [x, y] = key.split(',').map(Number), entry = grid.get(key); return [0, 1, 2, 3].filter(side => entry.edges[side] === region.kind).map(side => (y * 15 + x) * 4 + side) }))
        let forests = []
        for (const region of modelRegions(grid)) {
            // Separate parts of a tile can share the same smallest side, so scoring is compared across all sides.
            const known = before.areas.some(area => area.kind === region.kind && !area.open && !region.open && area.size === region.cells.length && settled.has(area.key) && region.cells.includes(at((area.key >> 2) % 15, Math.floor((area.key >> 2) / 15))) && keyOf(region) <= area.key)
            const gains = modelAreaGains(grid, region, count)
            if (!known) for (const gain of gains) points(gain.player, 'gebiete', gain.points)
            if (region.kind === 'F') forests.push(region)
        }
        for (const entry of after.tiles) if (entry.building) {
            const player = entry.building.owner, kind = entry.building.kind, near = around(entry).filter(other => other.building)
            if (kind === 'muehle') points(player, 'muehlen', Math.min(BALANCE.millCap, BALANCE.millPoints * near.filter(other => other.building.kind === 'hof').length))
            if (kind === 'rathaus') points(player, 'werke', N.rathaus.perNeighbour * near.filter(other => other.building.owner === player).length)
            if (kind === 'universitaet') points(player, 'werke', N.universitaet.perKind * new Set(own(after, player).map(other => other.building.kind).filter(id => !ALL.includes(id))).size)
            if (kind === 'jagdschloss') {
                const sizes = forests.filter(region => { const gains = modelAreaGains(grid, { ...region, cells: region.cells.length < 3 ? region.cells.concat(region.cells, region.cells) : region.cells }, count); return gains.some(gain => gain.player === player) }).map(region => region.cells.length)
                points(player, 'werke', Math.min(N.jagdschloss.cap, N.jagdschloss.perTile * Math.max(0, ...sizes)))
            }
        }
        expected.forEach((player, at) => {
            const stock = Math.floor(player.goods.reduce((sum, amount) => sum + amount, 0) / BALANCE.goodsPerPoint)
            points(at, 'vorrat', stock)
            if (has(after, at, 'zehntscheune')) points(at, 'werke', Math.max(0, Math.min(N.zehntscheune.cap, 2 * stock) - stock))
        })
    }
    return expected
}

test('Schiedsrichter: jede Buchung in zufälligen Partien, alle Szenarien, Längen, Personenzahlen und Schalter', () => {
    const seen = new Set(), casts = [['konrad', 'wendel', 'jakob', 'vreni'], ['adelheid', 'jakob', 'kunigunde', 'wendel'], ['vreni', 'kunigunde', 'konrad', 'adelheid']]
    let games = 0
    SCENARIO_IDS.forEach((scenario, n) => LENGTH_IDS.forEach((length, m) => {
        for (const switches of [0, 1, 2, 3, 4, 5, 6, 7]) {
            const players = 2 + (n + m + switches) % 3
            if (length === 'lang' && switches % 4 !== n % 4 || length === 'mittel' && switches % 2 !== n % 2) continue      // long games cost the most time
            const state = start(n * 100 + m * 10 + switches, { scenario, length, players, events: !!(switches & 1), works: !!(switches & 2), gifts: !!(switches & 4), characters: casts[(n + switches) % 3] })
            assert.deepEqual([state.setup.events, state.setup.works, state.setup.gifts], [!!(switches & 1), !!(switches & 2), !!(switches & 4)])
            if (state.setup.works) for (const player of state.players) player.goods = [9, 9, 9, 9]      // otherwise random play rarely gets enough for a masterpiece
            const tiles = state.stack.length + 3
            playOut(state, n + m + switches, (before, action, answer) => {
                const { state: after } = answer, expected = referee(before, action, after)
                if (before.event && action.type !== 'ende') seen.add(before.event)
                if (action.type === 'bauen') seen.add(action.building)
                after.players.forEach((player, seat) => {
                    assert.deepEqual(player.tally, expected[seat].tally, `${scenario} ${length} ${switches} Zug ${before.turn} ${JSON.stringify(action)} Platz ${seat}`)
                    assert.deepEqual(player.goods, expected[seat].goods, `${scenario} ${length} ${switches} Zug ${before.turn} ${JSON.stringify(action)} Vorrat ${seat}`)
                })
                assert.equal(after.stack.length + after.display.filter(tile => tile !== null).length + after.players.filter(player => player.hold !== null).length + after.tiles.filter(entry => entry.by >= 0).length, tiles)
            })
            games++
        }
    }))
    assert.ok(games >= 90, String(games))
    for (const id of ALL.concat(BUILDINGS.map(kind => kind.id), ['duerre', 'winter', 'fruehling', 'ernte', 'fund', 'flut', 'handel', 'markt', 'zuzug', 'fest', 'zimmerleute', 'pilger'])) assert.ok(seen.has(id), id + ' kam nie vor')
})
