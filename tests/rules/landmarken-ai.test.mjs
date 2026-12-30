// LANDMARKS: computer opponent. Legal moves, repeatability, no peeking into the stack, advice, levels and figures.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SKILLS, createThinker, plainTurn } from '../../modules/ch.paperhub.landmarken/rules/ai.mjs'
import { apply, bankRates, buildOptions, buildsLeft, finalOf, income, newGame, placements, preview, totalTurns, tradePlan } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { CHARACTERS, LEVELS } from '../../modules/ch.paperhub.landmarken/rules/characters.mjs'
import { BUILDINGS, costOf, kindOf } from '../../modules/ch.paperhub.landmarken/rules/buildings.mjs'
import { WORKS } from '../../modules/ch.paperhub.landmarken/rules/works.mjs'
import { ORDERS, orderProgress } from '../../modules/ch.paperhub.landmarken/rules/orders.mjs'
import { TILES } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { cellOf, createBoard } from '../../modules/ch.paperhub.landmarken/rules/board.mjs'
import { CHAPTERS } from '../../modules/ch.paperhub.landmarken/rules/chronicle.mjs'
import { BALANCE, RUBRICS } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { createRandom } from '../../modules/ch.paperhub.landmarken/rules/deck.mjs'
import { LENGTH_IDS, SCENARIO_IDS, STEPS, freeze, gridOf, modelInfluence, modelPlace, modelRegions, randomAction, withTiles } from './landmarken-hilfe.mjs'

const LEVEL_IDS = LEVELS.map(level => level.id), CHARACTER_IDS = CHARACTERS.map(character => character.id)
const table = (seats, options = {}) => newGame({
    scenario: options.scenario || 'koenigreich', length: options.length || 'kurz', events: options.events !== false, works: !!options.works, gifts: !!options.gifts, chapter: options.chapter,
    players: seats.map(([level, character], at) => ({ name: 'S' + at, kind: 'computer', level, character }))
}, options.seed || 1)

function answerOf(order, units = 1000) {
    const thinker = createThinker()
    thinker.begin(order)
    let answer, steps = 0
    do {
        answer = thinker.step(units)
        assert.ok(++steps < 5000)
        if (!answer.done) assert.deepEqual(answer.actions, [], 'vor dem Schluss gibt es keinen halben Zug')
    } while (!answer.done)
    assert.equal(answer.actions.problem, undefined, answer.actions.problem)
    return answer
}
const turnOf = (state, seed, units) => answerOf({ state, seed }, units).actions
const adviceFor = (state, units) => answerOf({ state, seed: 1, advice: true }, units).advice

// Replays the move with the rules engine. Every action must be legal.
function carryOut(state, actions, seen) {
    const turn = state.turn
    assert.equal(actions[actions.length - 1].type, 'ende')
    for (const action of actions) {
        assert.equal(state.turn, turn, 'nach «ende» folgt nichts mehr')
        const answer = apply(state, action)
        assert.ok(answer.ok, JSON.stringify(action) + ': ' + answer.error)
        if (seen) seen(action, answer, state)
        state = answer.state
    }
    return state
}

function playOut(state, seen) {
    while (state.phase !== 'ende') state = carryOut(state, turnOf(state, state.turn + 1), seen)
    return state
}

test('Ganze Partien: nur erlaubte Züge, alle Szenarien, Längen, Stufen, Figuren und Schalter', () => {
    let games = 0, works = 0, twice = 0, renewed = 0
    for (const scenario of SCENARIO_IDS) for (const length of LENGTH_IDS) {
        const count = 2 + games % 3, seats = []
        for (let i = 0; i < count; i++) seats.push([LEVEL_IDS[(games + i) % LEVEL_IDS.length], CHARACTER_IDS[(games * 5 + i) % 6]])
        const state = playOut(freeze(table(seats, { scenario, length, seed: 40 + games, works: games % 4 !== 0, gifts: games % 3 !== 0 })), (action, answer) => {
            if (answer.state.used.builds === 2 && action.type === 'bauen') twice++
            if (action.type === 'auslage') renewed++
        })
        works += state.works.filter(work => work.owner !== null).length
        assert.ok(state.result.winners.length > 0)
        assert.ok(state.players.every(player => player.points > 30), state.players.map(player => player.points).join())
        games++
    }
    assert.equal(games, SCENARIO_IDS.length * LENGTH_IDS.length)
    assert.ok(works > games / 2 && twice > 5 && renewed > 5, [works, twice, renewed].join())
})

test('Aus jeder Lage: auch mitten im Zug und aus wahllos gespielten Karten', () => {
    const random = createRandom(77), phases = { legen: 0, bauen: 0, gemerkt: 0, gebaut: 0, rat: 0 }
    for (let n = 0; n < 35; n++) {
        const level = LEVEL_IDS[n % LEVEL_IDS.length]
        let state = table([[level, CHARACTER_IDS[n % 6]], [level, null], [level, 'jakob']].slice(0, 2 + n % 2), { scenario: SCENARIO_IDS[n % 7], seed: 500 + n, works: n % 2 === 0, gifts: n % 3 === 0 })
        for (let step = 0; state.phase !== 'ende'; step++) {
            if (step % 7 === n % 7) {
                phases[state.phase]++
                if (state.used.hold || state.used.swap) phases.gemerkt++
                if (state.used.builds) phases.gebaut++
                freeze(state)
                if (n % 2) carryOut(state, turnOf(state, step))
                else { checkAdvice(state, adviceFor(state)); phases.rat++ }
            }
            state = apply(state, randomAction(state, random)).state
        }
        assert.deepEqual(turnOf(state, 1), [], 'nach dem Ende gibt es keinen Zug')
        assert.equal(adviceFor(state), undefined, 'und keinen Rat')
    }
    for (const phase in phases) assert.ok(phases[phase] > 5, phase + ' ' + phases[phase])
})

test('Gleicher Startwert, gleicher Zug, unabhängig von der Schrittweite', () => {
    let state = table([['fuerst', 'adelheid'], ['geselle', 'wendel'], ['meister', 'vreni']], { scenario: 'kueste', seed: 3, works: true, gifts: true })
    for (let n = 0; n < 12; n++) {
        const actions = turnOf(state, 9)
        assert.deepEqual(turnOf(state, 9, 1), actions)
        assert.deepEqual(turnOf(state, 9, 7), actions)
        assert.deepEqual(adviceFor(state, 1), adviceFor(state, 12))
        state = carryOut(state, actions)
    }
    const seeds = new Set()
    for (let seed = 1; seed < 12; seed++) seeds.add(JSON.stringify(turnOf(Object.assign({}, state, { current: 1 }), seed)))
    assert.ok(seeds.size > 1, 'ein Geselle spielt nicht jedes Mal gleich')
})

// Qt 6.10.3 does not sort stably. Here equal items deliberately come out in reverse order.
test('Eine nicht stabile Sortierung ändert weder Züge noch Rat noch Regeln', () => {
    const plain = Array.prototype.sort, record = () => {
        const lines = []
        LEVEL_IDS.forEach((level, n) => {
            let state = table([[level, 'konrad'], [level, 'wendel'], [level, 'vreni']], { seed: 210 + n, scenario: SCENARIO_IDS[n], works: true, gifts: true })
            while (state.phase !== 'ende') {
                const actions = turnOf(state, state.turn)
                if (state.turn % 4 === 0) lines.push(JSON.stringify(adviceFor(state)))
                state = carryOut(state, actions)
                lines.push(JSON.stringify([actions, state]))
            }
        })
        return lines
    }
    const usual = record()
    let ties = 0
    Array.prototype.sort = function (compare) {
        this.reverse()
        return plain.call(this, compare && ((a, b) => { const order = compare(a, b); if (order === 0 && a !== b) ties++; return order }))
    }
    try { assert.deepEqual(record(), usual) } finally { Array.prototype.sort = plain }
    assert.equal(ties, 0, 'jeder Vergleich entscheidet selbst')
})

test('Kein Blick in den Stapel: Bis etwas aufgedeckt wird, ändert die Reihenfolge nichts', () => {
    let reveals = 0, swaps = 0
    for (const level of LEVEL_IDS) for (const character of ['konrad', 'wendel']) {
        let state = table([[level, character], [level, 'jakob']], { seed: 11, scenario: 'fluss', works: true, gifts: true })
        while (state.phase !== 'ende') {
            const mixed = Object.assign({}, state, { stack: state.stack.slice().reverse() }), actions = turnOf(state, 5), other = turnOf(mixed, 5)
            const at = actions.findIndex(action => action.type === 'merken' || action.type === 'auslage')
            if (at < 0) assert.deepEqual(other, actions)
            else {
                reveals++
                if (actions.some(action => action.type === 'auslage')) swaps++
                assert.deepEqual(other.slice(0, at + 1), actions.slice(0, at + 1))
            }
            if (state.turn % 3 === 0) assert.deepEqual(adviceFor(mixed), adviceFor(state), 'auch ein Rat verrät nichts')
            state = carryOut(state, actions)
        }
    }
    assert.ok(reveals > 3 && swaps > 3)
})

test('Fällt das Rechnen aus, folgt ein einfacher erlaubter Zug', () => {
    let state = table([['meister', 'jakob'], ['meister', 'konrad']], { seed: 6 })
    for (let n = 0; n < 20 && state.phase !== 'ende'; n++) {
        const thinker = createThinker()
        thinker.begin({ state, seed: 1, profile: { skill: SKILLS.meister, style: null, hopes: null } })
        const answer = thinker.step(1)
        assert.ok(answer.done && answer.actions.problem)
        assert.deepEqual(answer.actions.slice(), plainTurn(state))
        state = carryOut(state, answer.actions)
    }
    assert.equal(state.phase, 'ende')
})

// ---- Advice ----

// All moves of the player to move, trading only for a building: { state, goods, points, gained }
function* allMoves(state) {
    const seat = state.current, lays = []
    if (state.phase === 'bauen') lays.push([])
    else for (const slot of ['merk', 0, 1, 2]) for (const spot of placements(state, slot)) for (const rot of spot.rots) lays.push([{ type: 'legen', slot, rot, x: spot.x, y: spot.y }])
    for (const lay of lays) {
        const laid = lay.reduce((now, action) => apply(now, action).state, state)
        yield outcomeOf(state, laid, seat)
        for (const option of buildOptions(laid)) {
            if (option.reason || !(option.affordable || option.trade)) continue
            const paid = option.affordable ? laid : tradePlan(laid, option.cost).actions.reduce((now, action) => apply(now, action).state, laid)
            yield outcomeOf(state, apply(paid, { type: 'bauen', building: option.building, x: option.x, y: option.y }).state, seat)
        }
    }
}

// goods and points apply after the end of the turn, state before it
function outcomeOf(before, after, seat) {
    const items = preview(after, { type: 'ende' }).items, delivery = items.filter(item => item.kind === 'lieferung').map(item => item.goods)
    const gained = after.players.map((player, at) => player.points - before.players[at].points + total(items.filter(item => item.player === at && (item.kind === 'auftrag' || item.kind === 'dom')).map(item => item.points)))
    return { state: after, goods: delivery.reduce((sum, goods) => sum.map((amount, i) => amount + goods[i]), after.players[seat].goods), points: gained[seat], gained }
}

const total = list => list.reduce((sum, amount) => sum + amount, 0)
const owned = (state, seat, kind) => state.tiles.filter(entry => entry.building && entry.building.owner === seat && entry.building.kind === kind)
const turnsAfter = state => Math.floor((totalTurns(state) - state.turn - 1) / state.players.length)
const stocked = (one, seat) => ({ ...one.state, players: one.state.players.map((player, at) => at === seat ? { ...player, goods: one.goods } : player) })
const ORDER_IDS = Object.fromEntries(ORDERS.map(order => [order.name, order.id])), WORK_BY = key => Object.fromEntries(WORKS.map(work => [work[key].charAt(0).toLowerCase() + work[key].slice(1), work.id]))

function millsOf(state, seat) {
    const farms = mill => state.tiles.filter(entry => entry.building && entry.building.kind === 'hof' && Math.max(Math.abs(entry.x - mill.x), Math.abs(entry.y - mill.y)) === 1).length
    return total(owned(state, seat, 'muehle').map(mill => Math.min(BALANCE.millCap, BALANCE.millPoints * farms(mill))))
}

function finalPoints(one, seat, id) {
    const entry = owned(one.state, seat, id)[0]
    return entry ? finalOf(stocked(one, seat), createBoard(one.state.tiles), seat, id, cellOf(entry.x, entry.y)).points : 0
}

// Free spaces that an own settlement reaches by road or water without passing another settlement
function waysOf(state, seat) {
    const grid = gridOf(state.tiles), found = new Set()
    for (const [water, letters] of [[false, 'S'], [true, 'RM']]) for (const from of grid.values()) {
        if (modelPlace(from, water) !== seat) continue
        const waiting = [from], seen = new Set([from])
        for (const cell of waiting) cell.edges.forEach((edge, side) => {
            const x = cell.x + STEPS[side][0], y = cell.y + STEPS[side][1], near = grid.get(x + ',' + y)
            if (!letters.includes(edge) || seen.has(near)) return
            if (!near) { if (x >= 0 && y >= 0 && x < 15 && y < 15) found.add(water + '/' + x + ',' + y); return }
            seen.add(near)
            if (modelPlace(near, water) === null) waiting.push(near)
        })
    }
    return found.size
}

// Open forests or mountains after the move: { size, leads, grown, wider }
function openRegions(before, after, seat, name) {
    const kind = name === 'Wald' ? 'F' : 'B', then = gridOf(before.tiles), now = gridOf(after.tiles), count = before.players.length, old = modelRegions(then).filter(region => region.kind === kind)
    return modelRegions(now).filter(region => region.kind === kind && region.open).map(region => {
        const sums = modelInfluence(now, region, count), parts = old.filter(part => part.nodes.some(node => region.nodes.includes(node)))
        return { size: region.cells.length, leads: sums.every((sum, at) => at === seat || sum < sums[seat]), grown: sums[seat] > modelInfluence(then, region, count)[seat], wider: parts.every(part => part.cells.length < region.cells.length) }
    })
}

// The other move does not bring an equally large region of the same kind anyway.
const onlyMine = ({ state, mine, other, seat }, kind, here, there) => openRegions(state, mine.state, seat, kind).some(region => here(region) && !openRegions(state, other.state, seat, kind).some(one => there(one) && one.size >= region.size))

// What may follow "but". Checked independently against other, a move with more points.
const CLAIMS = [
    [/^.+ liefert dir danach jeden Zug (.+)$/, ({ state, mine, other, seat }, goods) => turnsAfter(state) > 0 && goods.split(' und ').every(name => { const at = ['Holz', 'Stein', 'Nahrung', 'Gold'].indexOf(name); return income(mine.state, seat)[at] > Math.max(income(state, seat)[at], income(other.state, seat)[at]) })],
    [/^so bleibt dir mehr Vorrat für später$/, ({ state, mine, other }) => turnsAfter(state) > 0 && total(mine.goods) > total(other.goods)],
    [/^so zählt dein Vorrat am Schluss mehr$/, ({ state, mine, other }) => turnsAfter(state) === 0 && Math.floor(total(mine.goods) / BALANCE.goodsPerPoint) > Math.floor(total(other.goods) / BALANCE.goodsPerPoint)],
    [/^so behältst du mehr Rohstoffe für (.+)$/, ({ state, mine, other, seat }, a) => {
        const id = WORK_BY('a')[a], cost = costOf(state, seat, id), missing = goods => total(cost.map((amount, i) => Math.max(0, amount - goods[i])))
        return [mine, other].every(one => one.state.works.some(work => work.id === id && work.owner === null)) && missing(mine.goods) < missing(other.goods)
    }],
    [/^so kommst du beim Auftrag «(.+)» weiter$/, ({ state, mine, other, seat }, name) => {
        const id = ORDER_IDS[name], have = one => orderProgress(id, stocked(one, seat), seat).have, before = orderProgress(id, state, seat)
        return have(mine) < before.need && have(mine) > have(other) && have(mine) > before.have
    }],
    [/^so hast du mehr offene Wege für spätere Routen$/, ({ state, mine, other, seat }) => turnsAfter(state) > 0 && waysOf(mine.state, seat) > waysOf(other.state, seat)],
    [/^so liegst du in einem offenen (Wald|Gebirge) vorne$/, (facts, kind) => onlyMine(facts, kind, region => region.leads && region.grown, region => region.leads)],
    [/^so wächst dein Einfluss in einem offenen (Wald|Gebirge)$/, (facts, kind) => onlyMine(facts, kind, region => region.grown, region => region.grown)],
    [/^so wächst ein (Wald|Gebirge), in dem du vorne liegst$/, (facts, kind) => onlyMine(facts, kind, region => region.leads && region.wider && region.size > 1, region => region.leads)],
    [/^so (?:bringt deine Mühle|bringen deine Mühlen) am Schluss mehr$/, ({ mine, other, seat }) => millsOf(mine.state, seat) > millsOf(other.state, seat)],
    [/^so bringt (.+) am Schluss mehr$/, ({ mine, other, seat }, the) => finalPoints(mine, seat, WORK_BY('the')[the]) > finalPoints(other, seat, WORK_BY('the')[the])],
    [/^aus dem Dorf kann später eine Stadt werden$/, ({ state, mine, other, seat }) => turnsAfter(state) > 0 && owned(mine.state, seat, 'dorf').length > Math.max(owned(state, seat, 'dorf').length, owned(other.state, seat, 'dorf').length)],
    [/^so tauscht die Bank für dich künftig 2 gegen 1$/, ({ state, mine, other }) => turnsAfter(state) > 0 && bankRates(mine.state)[0] < bankRates(other.state)[0]],
    [/^dabei erhält auch (.+) (\d+) Punkte?$/, ({ state, mine, other }, name, points) => state.players.some((player, at) => player.name === name && other.gained[at] === Number(points) && other.gained[at] > mine.gained[at])]
]
const claims = new Map()

// The reason why nothing is built must fit the situation.
const waits = {}
function checkWaiting(state, now, text) {
    const sites = buildOptions(now).filter(option => !option.reason), ready = sites.filter(option => option.affordable || option.trade), goal = /Spare deinen Vorrat für (.+?)\./.exec(text)
    const said = !buildsLeft(now) ? 'Beende deinen Zug.' : !sites.length ? 'Hier lässt sich gerade nichts bauen. Beende deinen Zug.' : !ready.length ? turnsAfter(state) ? 'Zum Bauen reicht dein Vorrat noch nicht.' : 'Zum Bauen reicht dein Vorrat nicht. Beende deinen Zug.'
        : !turnsAfter(state) ? 'Ein Bau lohnt sich nicht mehr, dein Vorrat zählt am Schluss. Beende deinen Zug.' : goal ? goal[0] : 'Baue jetzt nichts und spare deinen Vorrat.'
    assert.ok(text.includes(said), said + ' fehlt in: ' + text)
    if (goal) { const id = WORK_BY('a')[goal[1]]; assert.ok(now.works.some(work => work.id === id && work.owner === null) && !ready.some(option => option.building === id), text) }
    waits[goal ? 'Spare' : said] = (waits[goal ? 'Spare' : said] || 0) + 1
}

// Advice must be executable exactly as given and yield the points it names. Its other statements are also recalculated.
function checkAdvice(state, advice) {
    const seat = state.current, reveals = advice.actions.findIndex(action => action.type === 'merken' || action.type === 'auslage'), text = advice.reason
    // Besides the totals, the result box has room for four lines of a good 60 characters at full size, see "detail" in GameScreen.qml.
    assert.ok(text.length > 10 && text.length <= 240 && /\.$/.test(text), text)
    assert.doesNotMatch(text, /undefined|NaN|null|ß|!/)
    if (reveals >= 0) {
        assert.deepEqual(advice.actions.map(action => action.type), [advice.step])
        assert.equal(advice.points, 0)
        assert.ok([advice.x, advice.y, advice.rot, advice.building, advice.site].every(value => value === null))
        const next = apply(state, advice.actions[0])
        assert.ok(next.ok && /Frage da(?:nach|nn) nochmals um Rat\.$/.test(text), text)
        assert.deepEqual(next.state.players[seat].goods, state.players[seat].goods, 'beides kostet nichts')
        if (advice.step === 'auslage') return
        assert.ok(text.includes('«' + TILES[state.display[advice.slot]].name + '»'), text)
        assert.equal(/ein neues Plättchen/.test(text), next.state.display[advice.slot] !== null, text)
        if (/für später/.test(text)) assert.ok(turnsAfter(state) > 0)
        if (/trotzdem noch legen/.test(text)) assert.ok(placements(next.state, 'merk').length > 0)
        if (/neu auslegst/.test(text)) assert.equal(apply(next.state, { type: 'auslage' }).state.players[seat].hold, state.display[advice.slot])
        return
    }
    let now = state
    for (const action of advice.actions) {
        const answer = apply(now, action)
        assert.ok(answer.ok, JSON.stringify(action) + ': ' + answer.error)
        now = answer.state
    }
    const lay = advice.actions.find(action => action.type === 'legen'), built = advice.actions.filter(action => action.type === 'bauen')
    assert.equal(advice.step, lay ? 'legen' : built.length ? 'bauen' : 'ende')
    if (lay) assert.deepEqual([advice.slot, advice.rot, advice.x, advice.y], [lay.slot, lay.rot, lay.x, lay.y])
    if (built.length) assert.deepEqual([advice.building, advice.site.x, advice.site.y], [built[0].building, built[0].x, built[0].y])
    else assert.deepEqual([advice.building, advice.site], [null, null])
    const orders = apply(now, { type: 'ende' }).items.filter(item => item.player === seat && item.kind === 'auftrag'), mine = outcomeOf(state, now, seat)
    assert.equal(advice.points, mine.points)
    if (advice.points && built.length) assert.ok(text.includes(advice.points + ' Punkt'), text)
    for (const item of orders) if (item.points > advice.points / 2) assert.match(text, /den Auftrag «/)
    if (lay && built.length) {
        assert.ok(text.startsWith('Lege hier und baue danach ') && built.every(action => text.includes(kindOf(action.building).a)), text)
        assert.equal(/mit Tausch/.test(text), advice.actions.some(action => action.type === 'tauschen'), text)
    }
    if (!lay && !built.length) checkWaiting(state, now, text)
    const lead = /(Ein anderer Zug bringt|Ein anderer Bau bringt|Ein Bau bringt|Ein Tausch bringt|Ohne Bau bekommst du) jetzt mehr Punkte, aber (.+)\.$/.exec(text), claim = lead && lead.slice(1)
    assert.equal(/mehr Punkte/.test(text), claim !== null, text)
    if (!claim) return
    assert.equal(lead[1] === 'Ein anderer Zug bringt', state.phase === 'legen', text)
    if (state.phase !== 'legen') assert.equal(/anderer|Ohne/.test(lead[1]), built.length > 0, text)
    const builds = one => one.state.tiles.filter(entry => entry.building).length > state.tiles.filter(entry => entry.building).length || owned(one.state, seat, 'stadt').length > owned(state, seat, 'stadt').length
    const rule = CLAIMS.find(([pattern]) => pattern.test(claim[1]))
    assert.ok(rule, 'unbekannte Behauptung: ' + text)
    claims.set(rule, (claims.get(rule) || 0) + 1)
    for (const other of allMoves(state)) if (other.points > advice.points && (state.phase === 'legen' || builds(other) === /Bau bringt/.test(lead[1])) && rule[1]({ state, mine, other, seat }, ...rule[0].exec(claim[1]).slice(1))) return
    assert.fail('nicht belegt: ' + text)
}

test('Rat: ausführbar, begründet, ohne Verdecktes, auch in der Bauphase und ohne Aufträge', () => {
    const steps = {}
    for (let n = 0; n < 6; n++) {
        let state = table([['meister', CHARACTER_IDS[n]], ['geselle', 'jakob']], { scenario: SCENARIO_IDS[n], seed: 60 + n, works: true, gifts: n % 2 === 1 })
        while (state.phase !== 'ende') {
            let advice = adviceFor(freeze(state))
            checkAdvice(state, advice)
            steps[advice.step] = (steps[advice.step] || 0) + 1
            // Follow step by step. Ask again in the building phase.
            for (let asked = 0; advice.step === 'merken' || advice.step === 'auslage'; asked++) {
                assert.ok(asked < 3, 'irgendwann folgt ein Plättchen')
                state = apply(state, advice.actions[0]).state
                advice = adviceFor(state)
                checkAdvice(state, advice)
            }
            state = apply(state, advice.actions[0]).state
            while (buildsLeft(state) > 0) {
                advice = adviceFor(state)
                checkAdvice(state, advice)
                steps[advice.step] = (steps[advice.step] || 0) + 1
                if (advice.step === 'ende') break
                const at = advice.actions.findIndex(action => action.type === 'bauen')
                for (const action of advice.actions.slice(0, at + 1)) state = apply(state, action).state
            }
            state = apply(state, { type: 'ende' }).state
        }
    }
    for (const step of ['merken', 'auslage', 'legen', 'bauen']) assert.ok(steps[step] > 0, JSON.stringify(steps))
    assert.ok(claims.size >= 6 && total([...claims.values()]) > 30, 'viele verschiedene Gründe: ' + [...claims].map(([rule, times]) => times + ' ' + rule[0]).join(', '))
})

// ---- Understanding what is new ----

test('Meisterwerke: Im letzten Zug zählt, was ein Rathaus zwischen eigenen Gebäuden am Schluss bringt', () => {
    const plain = withTiles(table([['fuerst', null], ['fuerst', null]], { events: false, length: 'mittel', works: true, seed: 5 }), [
        ['marktplatz', 7, 7, 0], ['landstrasse', 8, 7, 1], ['blumenwiese', 8, 6, 0, 'hof', 0], ['blumenwiese', 9, 6, 0, 'hof', 0], ['blumenwiese', 8, 8, 0, 'dorf', 0], ['blumenwiese', 9, 8, 0, 'dorf', 1]
    ])
    const player = goods => plain.players.map(one => Object.assign({}, one, { goods }))
    const state = Object.assign({}, plain, { round: 15, turn: 28, phase: 'bauen', placed: { x: 8, y: 7 }, works: [{ id: 'rathaus', owner: null, turn: null }], players: player(BALANCE.buildings.rathaus.cost) })
    const built = turnOf(state, 1).find(action => action.type === 'bauen')
    assert.equal(built.building, 'rathaus')
})

test('Kapitel: nur erlaubte Gebäude, keine Aufträge, eigene Zahl der Runden', () => {
    CHAPTERS.push({ id: 'probe', setup: { scenario: 'koenigreich', length: 'kurz' }, players: [], limits: { rounds: 6, orders: false, buildings: ['hof', 'saegewerk', 'steinbruch'] } })
    try {
        const kinds = new Set(), state = playOut(table([['geselle', 'vreni'], ['fuerst', 'konrad']], { chapter: 'probe', events: false, seed: 4 }), action => { if (action.type === 'bauen') kinds.add(action.building) })
        assert.equal(state.rounds, 6)
        assert.deepEqual([...kinds].sort(), ['hof', 'saegewerk', 'steinbruch'])
    } finally { CHAPTERS.pop() }
})

test('Zimmerleute: zwei Bauten, wenn genug im Lager liegt, sonst nie mehr als erlaubt', () => {
    let twice = 0
    for (let seed = 1; seed <= 6; seed++) for (const level of LEVEL_IDS) {
        const plain = table([[level, 'konrad'], ['meister', 'jakob']], { seed, events: false }), state = Object.assign({}, plain, { event: 'zimmerleute', players: plain.players.map(player => Object.assign({}, player, { goods: [6, 6, 6, 6] })) })
        const built = turnOf(state, seed).filter(action => action.type === 'bauen').length
        assert.ok(built <= BALANCE.events.zimmerleute.builds)
        if (built === 2) twice++
    }
    assert.ok(twice >= 18, twice + ' von 24')
})

test('Lager: Was sonst verfällt, wird getauscht', () => {
    const plain = withTiles(table([['meister', 'jakob'], ['meister', 'konrad']], { events: false, length: 'mittel', seed: 5 }), [['marktplatz', 7, 7, 0], ['landstrasse', 8, 7, 1], ['blumenwiese', 5, 5, 0, 'hof', 0], ['blumenwiese', 4, 5, 0, 'hof', 0]])
    const state = Object.assign({}, plain, { phase: 'bauen', placed: { x: 8, y: 7 }, used: { hold: false, swap: false, fair: false, builds: 1 }, players: plain.players.map(player => Object.assign({}, player, { goods: [2, 0, 9, 1] })) })
    assert.deepEqual(buildOptions(state), [])
    assert.ok(turnOf(state, 1).some(action => action.type === 'tauschen' && action.give === 'nahrung'))
})

// ---- Strength and figures ----

function duels(a, b, games) {
    let wins = 0
    for (let n = 0; n < games; n++) {
        const seats = n % 2 ? [b, a] : [a, b], state = playOut(table(seats, { scenario: SCENARIO_IDS[(n >> 1) % 7], seed: 900 + (n >> 1) }))
        if (state.result.winners.includes(n % 2)) wins += 1 / state.result.winners.length
    }
    return wins / games
}

test('Die höhere Stufe gewinnt öfter', () => {
    assert.ok(duels(['geselle', 'adelheid'], ['lehrling', 'kunigunde'], 28) > 0.55)
    assert.ok(duels(['meister', 'jakob'], ['geselle', 'konrad'], 28) > 0.55)
    assert.ok(duels(['fuerst', 'vreni'], ['geselle', 'wendel'], 14) > 0.65)
})

test('Jede Figur baut ihre Vorliebe häufiger als die anderen', () => {
    const built = {}, wanted = { kunigunde: 'burg', jakob: 'handelsposten', konrad: 'stadt', vreni: 'hof', wendel: 'saegewerk' }
    for (const id of CHARACTER_IDS) built[id] = { all: 0 }
    for (let n = 0; n < 30; n++) {
        const pair = [CHARACTER_IDS[n % 6], CHARACTER_IDS[(n + 1 + n % 5) % 6]]
        playOut(table(pair.map(id => ['meister', id]), { length: 'mittel', scenario: SCENARIO_IDS[n % 4], seed: 70 + n }), (action, answer, before) => {
            if (action.type !== 'bauen') return
            const own = built[pair[before.current]]
            own[action.building] = (own[action.building] || 0) + 1
            own.all++
        })
    }
    const share = (id, kind) => (built[id][kind] || 0) / built[id].all
    const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
    // Cities and castles are rare: with so few games a single figure varies a lot, the average of all does not.
    const ratios = Object.keys(wanted).map(id => share(id, wanted[id]) / mean(CHARACTER_IDS.filter(other => other !== id).map(other => share(other, wanted[id]))))
    assert.ok(mean(ratios) > 1.35 && Math.min(...ratios) > 1, ratios.map(ratio => ratio.toFixed(2)) + ' ' + JSON.stringify(built))
})

test('Vorlieben sind gültig, der Quelltext läuft in V4', () => {
    const rubrics = RUBRICS.map(rubric => rubric.id).concat('wald', 'gebirge'), kinds = BUILDINGS.map(building => building.id)
    for (const character of CHARACTERS) {
        assert.ok(Object.keys(character.style.kinds).every(id => kinds.includes(id)), character.id)
        assert.ok(Object.keys(character.style.rubrics).every(id => rubrics.includes(id)), character.id)
    }
    for (const name of ['ai.mjs', 'advice.mjs', 'worker.mjs']) {
        const source = readFileSync(new URL('../../modules/ch.paperhub.landmarken/rules/' + name, import.meta.url), 'utf8'), code = source.replace(/\/\/.*|"(?:\\.|[^"\\])*"/g, '')
        assert.notEqual(source.charCodeAt(0), 0xfeff)
        assert.doesNotMatch(source, /ß|\t|\r/)
        assert.doesNotMatch(code, /structuredClone|\?\.|\?\?|\.\.\.|\.flat\b|\.at\(|\basync\b|\bawait\b|import\.meta|console|Math\.random|\bDate\b|setTimeout|Object\.(?:entries|values|fromEntries)/, name)
        assert.doesNotMatch(code, /function\s*\*|\byield\b/, 'Generatoren bringen Qt 6.10.3 zum Absturz')
    }
})
