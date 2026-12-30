// LANDMARKS: saving, continuing, damaged data, statistics.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRandom } from '../../modules/ch.paperhub.landmarken/rules/deck.mjs'
import { RESOURCES } from '../../modules/ch.paperhub.landmarken/rules/tiles.mjs'
import { apply, buildOptions, newGame, placements, preview, progress, sites, standings } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { MAX_DAYS, MAX_FINISHED, MAX_GAMES, againOf, bestOf, currentGame, dropGame, emptyShelf, finishGame, gameOf, isFull, oldestGame, parseShelf, putGame, readState, summaryOf, writeShelf } from '../../modules/ch.paperhub.landmarken/rules/save.mjs'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { CHAPTERS, chapterGame, goalsOf, nextGoal } from '../../modules/ch.paperhub.landmarken/rules/chronicle.mjs'
import { dayGame, dayKey } from '../../modules/ch.paperhub.landmarken/rules/daily.mjs'
import { HONORS, honorsFor } from '../../modules/ch.paperhub.landmarken/rules/honors.mjs'
import { LENGTH_IDS, SCENARIO_IDS, freeze, numberOf, playOut, start } from './landmarken-hilfe.mjs'

const NOW = 1790000000000
const reload = shelf => parseShelf(writeShelf(shelf))
const copy = value => JSON.parse(JSON.stringify(value))
const begin = game => newGame({ ...game.setup, players: game.players }, game.seed)

// A save from the middle of a game
function stateAt(seed, options, enough) {
    let found = null
    playOut(start(seed, options), seed, (before, action, answer) => { if (!found && enough(answer.state)) found = answer.state })
    assert.ok(found)
    return found
}
const middle = (seed, phase = 'legen', options = { players: 3, scenario: 'fluss' }) => stateAt(seed, options, state => state.turn >= 14 && state.phase === phase)

test('Nach jeder Aktion speichern und laden ergibt denselben Zustand', () => {
    const characters = [['jakob', 'wendel', 'konrad', 'vreni'], ['adelheid', 'kunigunde', 'wendel', 'jakob']]
    let steps = 0
    SCENARIO_IDS.forEach((scenario, n) => LENGTH_IDS.forEach((length, m) => (m ? [2 + (n + m) % 3] : [2, 3, 4]).forEach(players => playOut(start(n * 9 + m * 3 + players, { scenario, length, players, events: (n + players) % 3 > 0, works: (n + m) % 3 > 0, gifts: (m + players) % 3 > 0, characters: characters[(n + players) % 2] }), n + m, (before, action, answer) => {
        // The history is only added in full at the end of a turn, otherwise the test takes too long.
        const state = action.type === 'ende' ? answer.state : { ...answer.state, log: answer.state.log.slice(-1) }
        const text = JSON.stringify(state)
        assert.equal(JSON.stringify(readState(JSON.parse(text))), text, 'sogar zeichengleich')
        steps++
    }))))
    assert.ok(steps > 3000, String(steps))
})

test('Eine geladene Partie läuft genau gleich weiter', () => {
    const plain = playOut(start(77, { players: 3, scenario: 'alpen', length: 'mittel' }), 5)
    const state = start(77, { players: 3, scenario: 'alpen', length: 'mittel' })
    // Before every step the save goes through the file.
    let shelf = putGame(emptyShelf(), null, state, NOW)
    playOut(state, 5, (before, action) => {
        const { shelf: read, repaired } = reload(shelf)
        assert.equal(repaired, false)
        shelf = putGame(read, read.active, apply(read.games[0].state, action).state, NOW + 1)
    })
    assert.deepEqual(shelf.games[0].state, plain)
})

test('Unbrauchbare Dateien', () => {
    for (const text of ['', 'null', '5', '"x"', '[]', '{', 'undefined', null, undefined, 5, {}, '{"games":', '\u0000']) assert.equal(parseShelf(text), null)
    const bare = parseShelf('{}')
    assert.equal(bare.repaired, true)
    assert.deepEqual(bare.shelf, emptyShelf())
    assert.deepEqual(reload(emptyShelf()), { shelf: emptyShelf(), repaired: false })
    assert.deepEqual(parseShelf('{"games":7,"finished":{},"stats":[],"prefs":"x","nextId":-4,"active":"a"}').shelf, emptyShelf())
})

test('Gezielt beschädigte Partien werden erkannt', () => {
    const laying = middle(6), building = middle(6, 'bauen'), over = playOut(start(6), 6)
    const broken = {
        'negativer Rohstoff': state => { state.players[0].goods[1] = -1 },
        'zu volles Lager': state => { state.players[0].goods[1] = 10 },
        'Figur fehlt': state => { state.players[0].character = null },
        'Figur doppelt': state => { state.players[0].character = state.players[1].character },
        'Wappen doppelt': state => { state.players[0].coat = state.players[1].coat },
        'Name leer': state => { state.players[0].name = '  ' },
        'Schalter fehlt': state => { delete state.setup.gifts },
        'Vermerk fehlt': state => { delete state.advised },
        'Ereignis trotz Schalter': state => { state.setup.events = false; state.event = 'markt' },
        'Meisterwerk trotz Schalter': state => { state.works = [{ id: 'dom', owner: null, turn: null }] },
        'zu oft gebaut': state => { state.used.builds++ },
        'Tausch ohne Gabe': state => { state.used.fair = true },
        'gemerkt und getauscht': state => { state.used.hold = state.used.swap = true },
        'halber Rohstoff': state => { state.players[0].goods[1] = 0.5 },
        'Punkte ohne Herkunft': state => { state.players[1].points += 5 },
        'Rubrik fehlt': state => { delete state.players[1].tally.routen },
        'Plättchen fehlt': state => { state.tiles.pop() },
        'Plättchen gedreht': state => { const entry = state.tiles.find(one => one.turn >= 0 && one.tile !== numberOf('kornfeld')); entry.rot = (entry.rot + 1) % 4; entry.tile = numberOf('almrand') },
        'Plättchen verschoben': state => { state.tiles[state.tiles.length - 1].x = 0; state.tiles[state.tiles.length - 1].y = 0 },
        'zwei auf einem Feld': state => { Object.assign(state.tiles[8], { x: state.tiles[7].x, y: state.tiles[7].y }) },
        'unbekanntes Plättchen': state => { state.tiles[3].tile = 86 },
        'Feld ausserhalb': state => { state.tiles[3].x = 15 },
        'Stapel zu kurz': state => { state.stack.pop() },
        'Stapel zu lang': state => { state.stack.push(1) },
        'Zug verschoben': state => { state.turn++ },
        'falsche Person dran': state => { state.current = (state.current + 1) % 3 },
        'falsche Runde': state => { state.round++ },
        'Phase unbekannt': state => { state.phase = 'warten' },
        'Phase vorgezogen': state => { state.phase = 'ende' },
        'eine Person': state => { state.players.length = 1 },
        'Wappen unbekannt': state => { state.players[0].coat = 'adler' },
        'Szenario unbekannt': state => { state.setup.scenario = 'toString' },
        'Länge unbekannt': state => { state.setup.length = 'hasOwnProperty' },
        'Auftrag unbekannt': state => { state.orders[0].id = 'constructor' },
        'Auftrag doppelt': state => { state.orders[0].id = state.orders[1].id },
        'Auftrag doppelt erfüllt': state => { state.orders[0].done = [1, 1]; state.orders[0].rounds = [1, 1] },
        'Auftrag ohne Runde': state => { state.orders[0].done = [1]; state.orders[0].rounds = [] },
        'Auftrag aus der Zukunft': state => { state.orders[0].done = [1]; state.orders[0].rounds = [state.round + 1] },
        'Gebäude auf falschem Boden': state => { const entry = state.tiles.find(one => one.building); entry.tile = numberOf('offenersee') },
        'Gebäude ohne Besitz': state => { state.tiles.find(one => one.building).building.owner = 7 },
        'Bauzug fehlt': state => { delete state.tiles.find(one => one.building).building.turn },
        'erster Bauzug nach dem letzten': state => { const { building } = state.tiles.find(one => one.building); building.first = building.turn + 3 },
        'erster Bauzug vor dem Plättchen': state => { state.tiles.find(one => one.building).building.first = -3 },
        'erster Bauzug ohne Zahl': state => { state.tiles.find(one => one.building).building.first = null },
        'Gebäude unbekannt': state => { state.tiles.find(one => one.building).building.kind = 'turm' },
        'Meisterwerk ohne Plättchen': state => { state.setup.works = true; state.works = [{ id: 'dom', owner: 0, turn: 3 }] },
        'Meisterwerk ausserhalb der Auswahl': state => { state.setup.works = true; state.works = [{ id: 'dom', owner: null, turn: null }]; state.tiles.find(one => one.building).building.kind = 'muenze' },
        'Version unbekannt': state => { state.version = 2 },
        'Ereignis unbekannt': state => { state.event = 'erdbeben' }
    }
    for (const name in broken) for (const base of [laying, building]) {
        const state = copy(base)
        broken[name](state)
        assert.equal(readState(state), null, name)
    }
    const traded = copy(stateAt(3, { scenario: 'inseln', players: 3, length: 'lang' }, state => state.routes.length > 1))
    assert.ok(readState(traded))
    for (const change of [list => list.push(copy(list[0])), list => list.pop(), list => { list[0].b = list[0].a }, list => { list[0].players = [0, 0] }, list => { list[0].a = 0 }, list => list[0].path.pop(), list => list[0].path.reverse(), list => { list[0].path[0] = 224 }]) {
        const state = copy(traded)
        change(state.routes)
        assert.equal(readState(state), null)
    }
    const early = copy(building)
    early.placed = null
    assert.equal(readState(early), null)
    // The result is recalculated, a history containing nonsense is dropped.
    const cheat = copy(over)
    cheat.result = { ranking: [[1], [0]], winners: [1, 0] }
    assert.deepEqual(readState(cheat).result, over.result)
    const noisy = copy(laying)
    noisy.log[0].items[0].text = 5
    noisy.log.push('x')
    assert.equal(readState(noisy).log.length, laying.log.length - 1)
})

test('Ein vorzeitiges Ende lässt sich speichern und laden', () => {
    const state = start(1), water = numberOf('offenersee'), slot = [0, 1, 2].find(at => placements(state, at).length), spot = placements(state, slot)[0]
    const laid = copy(apply(state, { type: 'legen', slot, x: spot.x, y: spot.y, rot: spot.rots[0] }).state)
    laid.stack = laid.stack.map(() => water)
    laid.display = laid.display.map(tile => tile === null ? null : water)
    const over = apply(laid, { type: 'ende' }).state
    assert.deepEqual([over.phase, over.turn], ['ende', 1])
    assert.deepEqual(readState(copy(over)), over)
})

test('Der erste Bauzug: Eine Stadt behält den ihres Dorfes, ältere Stände ohne das Feld gelten', () => {
    const has = (state, kind) => state.tiles.some(entry => entry.building && entry.building.kind === kind), upgrade = stateAt(41, { length: 'lang' }, state => has(state, 'stadt') && has(state, 'dorf')), cities = upgrade.tiles.filter(entry => entry.building && entry.building.kind === 'stadt')
    assert.ok(cities.length && cities.every(({ building }) => building.first < building.turn && building.first % 2 === building.owner))
    for (const { building } of upgrade.tiles.filter(entry => entry.building && entry.building.kind !== 'stadt')) assert.equal(building.first, building.turn)
    assert.deepEqual(readState(copy(upgrade)), upgrade)
    const change = edit => { const state = copy(upgrade); state.tiles.forEach(entry => { if (entry.building) edit(entry.building) }); return state }
    // Saved before this field existed: the game stays, and nothing counts as damaged.
    const old = change(building => { delete building.first }), shelf = putGame(emptyShelf(), null, upgrade, NOW), raw = copy(shelf)
    raw.games[0].state.tiles = copy(old.tiles)
    const read = parseShelf(JSON.stringify(raw))
    assert.deepEqual([read.repaired, read.shelf.games[0].state], [false, Object.assign(change(building => { building.first = building.turn }), { log: shelf.games[0].state.log })])
    assert.equal(playOut(read.shelf.games[0].state, 3).phase, 'ende')
    assert.equal(readState(change(building => { building.first -= building.kind === 'stadt' ? 1 : 0 })), null, 'der Zug einer anderen Person')
    assert.equal(readState(change(building => { building.first -= building.kind === 'dorf' ? 2 : 0 })), null, 'nur ein Ausbau hat zwei Bauzüge')
})

test('Eine kaputte Partie reisst die anderen nicht mit', () => {
    let shelf = emptyShelf()
    for (const seed of [6, 7, 8]) shelf = putGame(shelf, null, middle(seed), NOW + seed)
    const raw = copy(shelf)
    raw.games[1].state.players[0].goods = 'viel'
    const read = parseShelf(JSON.stringify(raw))
    assert.equal(read.repaired, true)
    assert.deepEqual(read.shelf.games.map(game => game.id), [1, 3])
    assert.equal(read.shelf.active, 3)
    assert.equal(read.shelf.nextId, 4, 'Kennungen werden nie neu vergeben')
})

test('Lange Namen werden beim Lesen gekürzt, die Partie bleibt', () => {
    const shelf = putGame(emptyShelf(), null, middle(6), NOW), raw = copy(shelf)
    raw.games[0].state.players[0].name = '  Annabelle Amalia Augusta '
    const read = parseShelf(JSON.stringify(raw))
    assert.deepEqual([read.repaired, read.shelf.games[0].state.players[0].name], [true, 'Annabelle Amal'])
    assert.deepEqual(readState(read.shelf.games[0].state), read.shelf.games[0].state)
    raw.games[0].state.players[0].name = '\u{1F98A}'.repeat(20)
    assert.equal(parseShelf(JSON.stringify(raw)).shelf.games[0].state.players[0].name, '\u{1F98A}'.repeat(14), 'kein halbes Zeichen')
})

const JUNK = [null, undefined, true, -1, 0, 1, 0.5, 1e308, 999, '', 'x', '__proto__', [], {}, [null], [[]], { x: 1 }, 'hof', 'ende', NaN]

// Replaces, deletes or duplicates something at a random place.
function spoil(root, random) {
    let node = root
    for (;;) {
        const keys = Object.keys(node), key = keys[random.below(keys.length)]
        if (key === undefined) return
        if (node[key] && typeof node[key] === 'object' && random.below(5)) { node = node[key]; continue }
        const how = random.below(4)
        if (how === 0) delete node[key]
        else if (how === 1 && Array.isArray(node)) node.push(copy(node[key] === undefined ? null : node[key]))
        else if (how === 2 && typeof node[key] === 'number') node[key] += random.below(2) ? 1 : -1
        else node[key] = JUNK[random.below(JUNK.length)]
        return
    }
}

test('Zufällige Schäden: nie eine Ausnahme, und was angenommen wird, ist spielbar', () => {
    const bases = [middle(6), middle(9, 'bauen'), middle(4, 'legen', { players: 2, scenario: 'inseln' }), playOut(start(2), 2)]
    let accepted = 0
    for (let n = 0; n < 2400; n++) {
        const random = createRandom(n), raw = putGame(emptyShelf(), null, copy(bases[n % bases.length]), NOW)
        for (let times = 1 + random.below(3); times > 0; times--) spoil(random.below(6) && raw.games && raw.games[0] ? raw.games[0] : raw, random)
        const read = parseShelf(JSON.stringify(raw))
        assert.ok(read)
        assert.equal(reload(read.shelf).repaired, false, 'das Ergebnis ist selbst einwandfrei')
        assert.ok(summaryOf(read.shelf).length <= 120)
        for (const { state } of read.shelf.games) {
            accepted++
            if (n % 6) continue
            const end = playOut(freeze(state), n, before => { sites(before); progress(before, 0); standings(before) })
            assert.equal(end.phase, 'ende')
        }
    }
    assert.ok(accepted > 150, accepted + ' angenommen')
})

// A store in which every part contains something
const DAY_KEYS = [...Array(12)].map((_, n) => '2026-12-' + (n + 10))
function richShelf() {
    let shelf = emptyShelf()
    for (const chapter of ['feld', 'markt', 'wald', 'pass']) shelf = through(shelf, begin(chapterGame(chapter, { name: 'Anna' })), 3)
    for (const day of DAY_KEYS) shelf = through(shelf, begin(dayGame(day, { name: 'Anna' })), 4)
    for (const seed of [2, 3, 4]) shelf = through(shelf, start(seed, { scenario: SCENARIO_IDS[seed], works: seed > 2 }), seed)
    shelf = Object.assign({}, shelf, { honors: HONORS.reduce((all, honor, n) => Object.assign(all, { [honor.id]: NOW - n }), {}), prefs: { seen: ['legen', 'bauen'], wait: true } })
    return putGame(shelf, null, middle(6), NOW)
}
function through(shelf, state, seed, change) {
    const end = copy(playOut(state, seed))
    if (change) change(end)
    const put = putGame(shelf, null, end, NOW)
    return finishGame(put, put.active, NOW)
}

test('Beschädigter Fortschritt: Nur der betroffene Eintrag fällt weg', () => {
    const rich = freeze(richShelf()), text = JSON.stringify(rich)
    assert.equal(writeShelf(rich), text)
    assert.deepEqual(parseShelf(text), { shelf: rich, repaired: false })
    const tables = ['chronicle', 'days', 'honors', 'best'], sizes = tables.map(key => Object.keys(rich[key]).length)
    assert.deepEqual(sizes, [4, 12, 24, sizes[3]])
    let lost = 0
    for (let n = 0; n < 800; n++) {
        const random = createRandom(n + 5000), raw = JSON.parse(text), table = tables[n % 4]
        delete raw.games
        spoil(raw[table], random)
        const read = parseShelf(JSON.stringify(raw)).shelf
        tables.forEach((key, at) => {
            const kept = Object.keys(read[key]).filter(id => JSON.stringify(read[key][id]) === JSON.stringify(rich[key][id])).length
            assert.ok(kept >= sizes[at] - (key === table ? 1 : 0), key + ' ' + n)
        })
        lost += sizes[n % 4] - Object.keys(read[table]).length
        assert.deepEqual([read.finished.length, read.stats], [rich.finished.length, rich.stats])
        assert.equal(reload(read).repaired, false)
        honorsFor(read); nextGoal(read); summaryOf(read)
    }
    assert.ok(lost > 200, lost + ' Einträge fielen weg')
    // Also completions, statistics and whole parts
    for (let n = 0; n < 450; n++) {
        const random = createRandom(n + 9000), raw = JSON.parse(text)
        delete raw.games
        spoil([raw.finished, raw.stats, raw][n % 3], random)
        const read = parseShelf(JSON.stringify(raw)).shelf
        assert.ok(read.finished.length >= rich.finished.length - 1 || n % 3 === 2)
        assert.equal(reload(read).repaired, false)
        honorsFor(read); nextGoal(read); summaryOf(read); bestOf(read, { scenario: 'fluss', length: 'kurz', works: true })
        for (const list of [read.stats.lengths, read.stats.levels, read.stats.characters]) for (const id in list) assert.ok(list[id].won <= list[id].played)
    }
})

test('Unbekanntes und Unmögliches im Fortschritt', () => {
    const attempt = { points: 5, won: true, advised: false }, day = { first: attempt, best: attempt, plays: 1 }
    const read = parseShelf(JSON.stringify(Object.assign(emptyShelf(), {
        chronicle: { feld: { seals: [true, false, true], alone: [true, false, false], points: 30 }, toString: {}, gibtesnicht: { seals: [true, true, true], alone: [true, true, true], points: 1 }, markt: { seals: [false, true, true], alone: [true, true, true], points: 3 }, wald: { seals: [true, true], alone: [true, true], points: 3 } },
        days: { '2026-02-30': day, '2025-01-01': day, '2027-01-01': day, '2027-01-02': { ...day, plays: 0 }, '2027-01-03': { ...day, best: { points: 4, won: true, advised: false } }, '2027-01-04': { ...day, best: { points: 9, won: true, advised: true } } },
        honors: { fuerst: NOW, constructor: NOW, tage: -1, siegel: 'heute' },
        best: { 'fluss/kurz/1': { points: 80, name: ' Annabelle Amalia Augusta ', at: NOW }, 'fluss/kurz/2': { points: 80, name: 'A', at: NOW }, 'fluss/kurz': { points: 80, name: 'A', at: NOW }, 'mars/kurz/0': { points: 80, name: 'A', at: NOW }, 'alpen/lang/0': { points: 80, name: ' ', at: NOW } }
    })))
    assert.equal(read.repaired, true)
    assert.deepEqual([read.shelf.chronicle, read.shelf.days], [{ feld: { seals: [true, false, true], alone: [true, false, false], points: 30 } }, { '2027-01-01': day }])
    assert.deepEqual([read.shelf.honors, read.shelf.best], [{ fuerst: NOW }, { 'fluss/kurz/1': { points: 80, name: 'Annabelle Amal', at: NOW } }])
    for (const wrong of [null, 5, 'x', [], [1]]) assert.deepEqual(parseShelf(JSON.stringify(Object.assign(emptyShelf(), { chronicle: wrong, days: wrong, honors: wrong, best: wrong }))).shelf, emptyShelf())
})

test('Abgeschnittener und verdrehter Text wirft nie', () => {
    const text = JSON.stringify(putGame(emptyShelf(), null, middle(6), NOW)), random = createRandom(1)
    for (let n = 0; n < 400; n++) {
        const at = random.below(text.length), sign = String.fromCharCode(32 + random.below(90))
        assert.doesNotThrow(() => parseShelf(text.slice(0, at)))
        assert.doesNotThrow(() => parseShelf(text.slice(0, at) + sign + text.slice(at + 1)))
    }
})

test('Unsinnige Aktionen werfen nie und ändern nichts', () => {
    const states = [middle(6), middle(6, 'bauen'), playOut(start(2), 2)].map(freeze), random = createRandom(4)
    const types = ['merken', 'auslage', 'legen', 'bauen', 'tauschen', 'ende', 'x'], values = JUNK.concat(RESOURCES, ['merk', 2, 3, 7, 'dorf', 'burg'])
    for (let n = 0; n < 6000; n++) {
        const action = { type: types[random.below(types.length)] }
        for (const key of ['slot', 'x', 'y', 'rot', 'building', 'give', 'take', 'times']) if (random.below(4)) action[key] = values[random.below(values.length)]
        const state = states[n % 3], answer = apply(state, action)
        if (answer.ok) assert.notEqual(readState(copy(answer.state)), null, JSON.stringify(action))
        else assert.match(answer.error, /^[A-ZÄÖÜ].*\.$/)
        assert.equal(preview(state, action).ok, answer.ok)
    }
    for (const state of states) { buildOptions(state); for (const slot of JUNK) placements(state, slot) }
})

test('Ablage: höchstens sechs Partien, die am längsten nicht gespielte weicht', () => {
    let shelf = emptyShelf()
    for (let n = 0; n < MAX_GAMES; n++) shelf = putGame(shelf, null, start(n), NOW + n)
    for (const id of [1, 2, 4]) shelf = putGame(shelf, id, start(id), NOW + 10 + id)
    assert.ok(isFull(shelf))
    assert.equal(oldestGame(shelf).id, 3)
    const before = JSON.stringify(shelf), more = putGame(shelf, null, start(9), NOW + 99)
    assert.equal(JSON.stringify(shelf), before)
    assert.deepEqual(more.games.map(game => game.id), [1, 2, 4, 5, 6, 7])
    assert.equal(more.active, 7)
    const again = putGame(more, 2, start(5), NOW + 100)
    assert.deepEqual([again.games.length, again.active, again.games[1].savedAt], [6, 2, NOW + 100])
    const dropped = dropGame(again, 2)
    assert.deepEqual([dropped.games.length, dropped.active, oldestGame(emptyShelf())], [5, null, null])
    assert.equal(dropGame(dropped, 99).games.length, 5)
})

test('Springt die Uhr zurück, bleibt die zuletzt gespielte Partie die aktuelle', () => {
    let shelf = emptyShelf()
    for (let n = 0; n < MAX_GAMES; n++) shelf = putGame(shelf, null, start(n), NOW + 86400000 + n)
    shelf = putGame(shelf, 3, start(3), NOW)                    // the clock is now one day earlier
    assert.ok(shelf.games.every(game => game.id === 3 || game.savedAt < shelf.games[2].savedAt))
    assert.equal(currentGame(shelf).id, 3)
    assert.equal(currentGame(Object.assign({}, shelf, { active: null })).id, 3)
    assert.deepEqual(reload(shelf), { shelf, repaired: false })
    assert.equal(putGame(shelf, null, start(9), NOW - 5e11).games.some(game => game.id === 3), true, 'die eben gespielte weicht nicht')
    // Even a clock set absurdly far ahead loses nothing.
    for (const time of [0, 8e15]) {
        let odd = putGame(emptyShelf(), null, start(1), time)
        for (let n = 0; n < 5; n++) odd = putGame(putGame(odd, 1, start(1), 0), null, start(n), NOW)
        if (time) for (const game of odd.games) assert.ok(game.savedAt >= time)
        assert.equal(currentGame(odd).id, odd.active)
    }
    // Map table, library and "Continue" all mean the same game.
    const opened = Object.assign({}, shelf, { active: 5 })
    assert.equal(currentGame(opened).id, 5)
    assert.equal(currentGame(emptyShelf()), null)
})

test('Je Kapitel und je Tag gibt es höchstens eine offene Partie', () => {
    const chapter = begin(chapterGame('markt', { name: 'Anna' })), day = begin(dayGame('2026-12-28', { name: 'Anna' })), other = begin(dayGame('2026-12-29', { name: 'Anna' }))
    let shelf = [start(1), chapter, day, start(2), other].reduce((all, state, n) => putGame(all, null, state, NOW + n), emptyShelf())
    assert.deepEqual([gameOf(shelf, chapter.setup).id, gameOf(shelf, day.setup).id, gameOf(shelf, other.setup).id, gameOf(shelf, start(1).setup)], [2, 3, 5, null])
    const later = playOutTo(chapter, 5)
    shelf = putGame(shelf, 2, later, NOW + 9)
    assert.deepEqual(shelf.games.map(game => game.id), [1, 2, 3, 4, 5], 'weiterspielen behält den Platz')
    shelf = putGame(shelf, null, chapter, NOW + 10)
    assert.deepEqual([shelf.games.map(game => game.id), gameOf(shelf, chapter.setup).state.turn, shelf.active], [[1, 3, 4, 5, 6], 0, 6], 'von vorn beginnen ersetzt die offene')
    // Two open games of the same chapter in the file: the second stays as a free game.
    const raw = copy(shelf)
    raw.games.push({ id: 9, savedAt: NOW, state: copy(later) })
    const read = parseShelf(JSON.stringify(raw))
    assert.deepEqual([read.repaired, read.shelf.games.map(game => game.state.setup.chapter)], [true, [null, null, null, null, 'markt', null]])
    assert.equal(playOut(read.shelf.games[5].state, 1).phase, 'ende')
})

function playOutTo(state, turns) { let found = null; playOut(state, turns, (before, action, answer) => { if (!found && answer.state.turn === turns) found = answer.state }); return found }

test('Neu starten und Nochmals', () => {
    const chapter = playOut(begin(chapterGame('gabe', { name: 'Anna', character: 'vreni', coat: 'eule' })), 1), marked = Object.assign({}, chapter, { advised: true })
    for (const rematch of [false, true]) assert.deepEqual(begin(againOf(marked, 77, rematch)), begin(chapterGame('gabe', { name: 'Anna', character: 'vreni', coat: 'eule' })), 'gleicher Stapel, gleiche Plätze, kein Vermerk')
    const day = begin(dayGame('2027-01-03', { name: 'Anna' }))
    assert.deepEqual(begin(againOf(playOutTo(day, 7), 5, true)), day, 'auch nach Mitternacht gilt der Tag der Partie')
    const free = start(8, { players: 3, works: true, gifts: true })
    assert.deepEqual([begin(againOf(free, 77, false)).seed, begin(againOf(free, 77, false)).players.map(player => player.name)], [77, ['Anna', 'Beat', 'Cora']])
    assert.deepEqual(begin(againOf(free, 77, true)).players.map(player => player.name), ['Beat', 'Cora', 'Anna'])
    assert.deepEqual(againOf(free, 77, true).setup, free.setup)
})

test('Sparsam schreiben: zeichengleich mit JSON.stringify, und Unverändertes wird nicht neu geschrieben', () => {
    let shelf = richShelf()
    for (let n = 0; n < 4; n++) shelf = putGame(shelf, null, middle(n + 10), NOW + n)
    assert.equal(writeShelf(shelf), JSON.stringify(shelf))
    let state = shelf.games[0].state, share = 0
    const stringify = JSON.stringify, id = shelf.games[0].id
    for (let steps = 0; steps < 12; steps++) {
        const slot = [0, 1, 2].find(at => placements(state, at).length), spot = state.phase === 'legen' && placements(state, slot)[0]
        state = apply(state, spot ? { type: 'legen', slot, x: spot.x, y: spot.y, rot: spot.rots[0] } : { type: 'ende' }).state
        shelf = putGame(shelf, id, state, NOW + 50 + steps)
        let fresh = 0
        JSON.stringify = value => { const text = stringify(value); fresh += text ? text.length : 0; return text }
        const text = writeShelf(shelf)
        JSON.stringify = stringify
        assert.equal(text, stringify(shelf))
        assert.equal(writeShelf(Object.assign({}, shelf)), text)
        if (steps) share = Math.max(share, fresh / text.length)
    }
    assert.ok(share < 0.1, 'höchstens ' + Math.round(share * 100) + ' % neu geschrieben')
    // Quirks of the interface: undefined is dropped as with JSON.stringify
    const odd = Object.assign({}, shelf, { prefs: { a: undefined, b: [undefined], c: 'ü"\n' }, extra: undefined })
    assert.equal(writeShelf(odd), JSON.stringify(odd))
})

test('Ruhende Partien behalten acht Züge des Verlaufs, die gespielte alles', () => {
    const long = playOutTo(start(4, { length: 'lang' }), 30), other = playOutTo(start(5), 12)
    let shelf = putGame(putGame(emptyShelf(), null, long, NOW), null, other, NOW)
    assert.deepEqual(shelf.games.map(game => game.state.log.length), [8, 12])
    assert.deepEqual(shelf.games[0].state.log, long.log.slice(-8))
    assert.deepEqual({ ...shelf.games[0].state, log: long.log }, long, 'sonst fehlt nichts')
    const rest = shelf.games[0]
    shelf = putGame(shelf, 2, other, NOW)
    assert.equal(shelf.games[0], rest, 'Unverändertes bleibt dasselbe Objekt')
    assert.deepEqual(reload(shelf), { shelf, repaired: false })
    assert.equal(playOut(shelf.games[0].state, 1).phase, 'ende')
})

// The table from the design, section 9: per row [games, levels, best scores, day, seals]
test('Was ein Abschluss zählt', () => {
    const won = seat => state => { state.result = { ranking: [[seat], [1 - seat]], winners: [seat] } }
    const points = (amount, more) => state => { state.players[0].points = amount; won(0)(state); if (more) more(state) }
    const advised = state => { state.advised = true }, free = () => start(3), day = () => begin(dayGame('2026-12-28', { name: 'Anna' })), chapter = () => begin(chapterGame('stadtrecht', { name: 'Anna' }))
    const levels = shelf => LEVEL_IDS.reduce((sum, id) => sum + shelf.stats.levels[id].played, 0), LEVEL_IDS = ['lehrling', 'geselle', 'meister', 'fuerst']
    const counted = shelf => [shelf.stats.games, levels(shelf), Object.keys(shelf.best).length, Object.keys(shelf.days).length, Object.keys(shelf.chronicle).length]

    const once = through(emptyShelf(), free(), 1, points(50))
    assert.deepEqual(counted(once), [1, 1, 1, 0, 0])
    assert.deepEqual([bestOf(once, once.finished[0]), bestOf(once, { scenario: 'koenigreich', length: 'kurz', works: true }), once.finished[0].news.best], [{ points: 50, name: 'Anna', at: NOW }, null, false], 'der erste Eintrag ist kein Rekord')
    const lower = through(once, free(), 1, points(50)), higher = through(lower, free(), 1, points(51))
    assert.deepEqual([lower.finished[0].news.best, lower.best, higher.finished[0].news.best, bestOf(higher, free().setup).points, higher.stats.record.points], [false, once.best, true, 51, 51])
    assert.deepEqual([higher.stats.characters.kunigunde, higher.stats.lengths.kurz, higher.stats.levels.meister], [{ played: 3, won: 3 }, { played: 3, won: 3 }, { played: 3, won: 3 }])
    const helped = through(once, free(), 1, points(99, advised))
    assert.deepEqual([counted(helped), helped.best, helped.stats.record.points, helped.finished[0].advised], [[2, 1, 1, 0, 0], once.best, 50, true])

    // The strongest level at the table counts, the easiest one has its counter too. In older stores it is missing and 0.
    const seated = list => state => { state.players = [state.players[0]].concat(list.map((level, n) => Object.assign({}, state.players[1], { level, character: ['jakob', 'konrad'][n] }))); state.result = { ranking: [[0], [1]], winners: [0] } }
    const easy = through(emptyShelf(), free(), 1, seated(['lehrling'])), mixed = through(easy, start(3, { players: 3 }), 1, seated(['lehrling', 'geselle']))
    assert.deepEqual(LEVEL_IDS.map(id => mixed.stats.levels[id].played), [1, 1, 0, 0])
    const plain = through(emptyShelf(), free(), 1), old = copy(plain)
    delete old.stats.levels.lehrling
    assert.deepEqual(parseShelf(JSON.stringify(old)), { shelf: plain, repaired: false })
    assert.deepEqual(parseShelf(JSON.stringify(old)).shelf.stats.levels.lehrling, { played: 0, won: 0 })
    delete old.stats.levels.geselle
    assert.equal(parseShelf(JSON.stringify(old)).repaired, true, 'was es immer gab, darf nicht fehlen')

    // Map of the Day: first and best attempt. Without advice beats with advice, then victory, then points.
    let days = through(emptyShelf(), day(), 1, points(40, won(1)))
    assert.deepEqual([counted(days), days.finished[0].day], [[1, 1, 1, 1, 0], '2026-12-28'])
    const row = (amount, wins, help) => ({ points: amount, won: wins, advised: help }), key = '2026-12-28'
    assert.deepEqual(days.days[key], { first: row(40, false, false), best: row(40, false, false), plays: 1 })
    for (const [amount, change, best] of [[90, advised, row(40, false, false)], [30, null, row(30, true, false)], [80, won(1), row(30, true, false)], [31, null, row(31, true, false)], [31, null, row(31, true, false)]]) {
        days = through(days, day(), 1, points(amount, change))
        assert.deepEqual([days.days[key].best, days.days[key].first], [best, row(40, false, false)])
    }
    assert.deepEqual([counted(days), days.days[key].plays, bestOf(days, day().setup).points], [[6, 2, 1, 1, 0], 6, 40], 'Wiederholungen zählen nur als Partie, dazu einmal der erste Sieg')
    const started = through(emptyShelf(), day(), 1, points(70, advised))
    assert.deepEqual([counted(started), through(started, day(), 1, points(5, won(1))).days[key].best], [[1, 0, 0, 1, 0], row(5, false, false)])

    // Chapters: seals accumulate, "without advice" is noted per objective.
    const orders = count => state => { [state.orders, state.players[0].orders].reduce((all, list) => all.concat(list), []).forEach((order, n) => { if (order.rounds) { order.done = n < count ? [0] : []; order.rounds = n < count ? [1] : [] } else order.done = n < count }); state.tiles.forEach(entry => { entry.building = null }) }
    let book = through(emptyShelf(), chapter(), 1, points(20, orders(0)))
    assert.deepEqual([counted(book), book.chronicle.stadtrecht], [[1, 1, 0, 0, 1], { seals: [false, false, false], alone: [false, false, false], points: 20 }])
    book = through(book, chapter(), 1, points(60, state => { orders(4)(state); state.advised = true }))
    assert.deepEqual([book.chronicle.stadtrecht, book.finished[0].news.seals], [{ seals: [true, true, false], alone: [false, false, false], points: 60 }, [0, 1]])
    book = through(book, chapter(), 1, points(30, orders(2)))
    assert.deepEqual([book.chronicle.stadtrecht, book.finished[0].news.seals, counted(book)], [{ seals: [true, true, false], alone: [true, false, false], points: 60 }, [], [3, 1, 0, 0, 1]])
    assert.deepEqual([book.finished[0].chapter, book.stats.record], ['stadtrecht', null])

    // Masterpieces only count if a human built them. Several humans: no level, but figures and best score.
    const works = through(emptyShelf(), start(3, { works: true }), 1, state => { state.works = [{ id: 'dom', owner: 0, turn: 1 }, { id: 'muenze', owner: 1, turn: 2 }] })
    assert.deepEqual([works.stats.works.dom, works.stats.works.muenze, works.finished[0].works], [1, 0, [{ id: 'dom', owner: 0 }, { id: 'muenze', owner: 1 }]])
    assert.ok(works.best['koenigreich/kurz/1'])
    const couple = through(emptyShelf(), free(), 1, points(30, state => { Object.assign(state.players[1], { kind: 'mensch', level: null, points: 44 }) }))
    assert.deepEqual([levels(couple), couple.stats.characters.jakob, couple.stats.characters.kunigunde, bestOf(couple, free().setup).name], [0, { played: 1, won: 0 }, { played: 1, won: 1 }, 'Beat'])
    const robots = through(emptyShelf(), free(), 1, state => { Object.assign(state.players[0], { kind: 'computer', level: 'meister' }) })
    assert.deepEqual([counted(robots), robots.stats.record], [[1, 0, 0, 0, 0], null])

    // Abandoned, replaced, deleted: nothing
    const left = dropGame(putGame(once, null, playOutTo(free(), 6), NOW), 2)
    assert.deepEqual([left.stats, left.best, left.finished.length], [once.stats, once.best, 1])
})

test('Absturz zwischen Speichern und Abschluss: Siegel, Tage und Ehrenzeichen zählen genau einmal', () => {
    for (const state of [begin(chapterGame('feld', { name: 'Anna' })), begin(dayGame('2026-12-28', { name: 'Anna' }))]) {
        const over = playOut(state, 2), before = putGame(emptyShelf(), null, over, NOW), once = finishGame(before, 1, NOW)
        // The save from before completion is in the file: it is made up on the next start, and doing it again changes nothing.
        const late = finishGame(reload(before).shelf, 1, NOW)
        assert.deepEqual(late, once)
        assert.equal(finishGame(late, 1, NOW + 1), late)
        assert.equal(putGame(late, 1, over, NOW + 1), late)
        assert.deepEqual(reload(late), { shelf: late, repaired: false })
        const entry = late.days['2026-12-28']
        assert.ok(entry ? entry.plays === 1 : late.chronicle.feld)
        assert.deepEqual(before.days, {}, 'die alte Ablage bleibt, wie sie war')
    }
})

test('Mitternacht: Es zählt der Tag, an dem die Karte begonnen wurde', () => {
    const evening = dayKey(new Date(2026, 11, 28, 23, 58)), state = begin(dayGame(evening, { name: 'Anna' }))
    const shelf = finishGame(putGame(emptyShelf(), null, playOut(state, 1), new Date(2026, 11, 29, 0, 20).getTime()), 1, new Date(2026, 11, 29, 0, 20).getTime())
    assert.deepEqual([Object.keys(shelf.days), shelf.finished[0].day], [['2026-12-28'], '2026-12-28'])
    // A wrong day in the file turns into a free game.
    for (const wrong of ['2026-02-30', '1970-01-01', '28.12.2026', 7, {}, '']) {
        const raw = copy(state)
        raw.setup.day = wrong
        assert.deepEqual(readState(raw), { ...state, setup: { ...state.setup, day: null } })
    }
    const both = copy(begin(chapterGame('feld', {})))
    both.setup.day = '2026-12-28'
    assert.deepEqual([readState(both).setup.chapter, readState(both).setup.day], ['feld', null], 'nie beides')
})

test('Volles Regal: sechs Partien, dreissig Abschlüsse, vierhundert Tage', () => {
    let shelf = richShelf()
    const attempt = { points: 111, won: true, advised: false }, keys = [...Array(MAX_DAYS + 30)].map((_, n) => new Date(Date.UTC(2026, 5, 1 + n)).toISOString().slice(0, 10))
    // Even when played in reverse order, the earliest days are dropped.
    const days = keys.slice().reverse().reduce((all, key) => Object.assign(all, { [key]: { first: attempt, best: attempt, plays: 2 } }), {})
    const crowded = parseShelf(JSON.stringify(Object.assign({}, shelf, { days })))
    assert.deepEqual([crowded.repaired, Object.keys(crowded.shelf.days).sort()], [true, keys.slice(30)])
    shelf = Object.assign({}, crowded.shelf, { chronicle: CHAPTERS.reduce((all, chapter) => Object.assign(all, { [chapter.id]: { seals: [true, true, true], alone: [true, true, true], points: 200 } }), {}) })
    for (const scenario of SCENARIO_IDS) for (const length of LENGTH_IDS) for (const works of [0, 1]) shelf.best[scenario + '/' + length + '/' + works] = { points: 200, name: 'W'.repeat(14), at: NOW }
    const late = begin(dayGame('2027-08-20', { name: 'Anna' }))
    shelf = through(shelf, late, 1)
    assert.deepEqual([Object.keys(shelf.days).length, shelf.days[keys[30]], !!shelf.days['2027-08-20']], [MAX_DAYS, undefined, true])
    while (shelf.finished.length < MAX_FINISHED) shelf = through(shelf, start(1), 1)
    const long = playOutTo(start(4, { length: 'lang', players: 4, works: true, gifts: true }), 84)
    while (!isFull(shelf)) shelf = putGame(shelf, null, long, NOW)
    assert.deepEqual([shelf.games.length, shelf.finished.length], [MAX_GAMES, MAX_FINISHED])
    const text = writeShelf(shelf)
    assert.equal(text, JSON.stringify(shelf))
    assert.deepEqual(parseShelf(text), { shelf, repaired: false })
    assert.ok(text.length < 400000, text.length + ' Zeichen, erlaubt sind 4 MB')
    assert.equal(nextGoal(shelf), null)
})

test('Ein Abschluss zählt genau einmal', () => {
    const over = playOut(start(6), 6), open = middle(6)
    let shelf = putGame(emptyShelf(), null, open, NOW)
    assert.equal(finishGame(shelf, 1, NOW), shelf, 'eine laufende Partie zählt nicht')
    shelf = putGame(shelf, 1, over, NOW)
    const once = finishGame(shelf, 1, NOW + 5)
    assert.deepEqual([once.games.length, once.active, once.finished.length, once.stats.games], [0, null, 1, 1])
    assert.equal(finishGame(once, 1, NOW + 6), once)
    assert.equal(putGame(once, 1, over, NOW + 7), once, 'der Schlussbildschirm darf ruhig nochmals speichern')
    assert.deepEqual(reload(once), { shelf: once, repaired: false })
    // Crash between saving and completion: it is made up on the next start.
    assert.deepEqual(finishGame(reload(shelf).shelf, 1, NOW + 5), once)

    const human = over.players[0], won = over.result.winners.includes(0) ? 1 : 0
    assert.deepEqual(once.stats.levels.meister, { played: 1, won })
    assert.equal(once.stats.scenarios.koenigreich, 1)
    assert.deepEqual(once.stats.record, { points: human.points, name: 'Anna', scenario: 'koenigreich', length: 'kurz', at: NOW + 5 })
    assert.deepEqual(once.finished[0].winners, over.result.winners)
    assert.deepEqual(Object.keys(once.finished[0]), ['id', 'at', 'scenario', 'length', 'rounds', 'chapter', 'day', 'advised', 'works', 'winners', 'ranking', 'players', 'news'])

    let many = once
    for (let n = 0; n < MAX_FINISHED + 5; n++) { many = putGame(many, null, over, NOW); many = finishGame(many, many.active, NOW + n) }
    assert.deepEqual([many.finished.length, many.stats.games, many.finished[0].id], [MAX_FINISHED, MAX_FINISHED + 6, MAX_FINISHED + 6])
})

test('Einstellungen bleiben einfache Werte', () => {
    const prefs = { namen: ['Anna', 'Beat'], ereignisse: true, tief: { a: { b: { c: 1 } } } }
    const shelf = Object.assign(emptyShelf(), { prefs })
    assert.deepEqual(reload(shelf), { shelf, repaired: false })
    const read = parseShelf('{"games":[],"prefs":{"__proto__":{"x":1},"a":{"b":{"c":{"d":{"e":1}}}}}}').shelf.prefs
    assert.deepEqual(Object.keys(read), ['a'])
    assert.deepEqual(read.a, { b: { c: { d: null } } })
})

test('Zeile für die Bibliothek', () => {
    assert.equal(summaryOf(emptyShelf()), '')
    let shelf = putGame(emptyShelf(), null, start(1), NOW)
    assert.equal(summaryOf(shelf), 'Runde 1 von 10, Anna am Zug, Mittelalterliches Königreich')
    shelf = putGame(putGame(shelf, null, start(2), NOW), null, middle(6), NOW)
    assert.match(summaryOf(shelf), /^Runde 5 von 10, \S+ am Zug, Flusslandschaft, 2 weitere Partien$/)
    const long = copy(start(1))
    long.players[0].name = 'W'.repeat(14)
    for (let n = 0; n < 6; n++) shelf = putGame(shelf, null, long, NOW)
    assert.ok(summaryOf(shelf).length <= 120)
    const over = playOut(start(6), 6), done = finishGame(putGame(emptyShelf(), null, over, NOW), 1, NOW)
    assert.match(summaryOf(done), /^Letzte Partie: (Anna|Beat) gewinnt mit \d+ Punkten$/)
    // If all are tied, nobody wins, as on the pages (outcomeText in parts/pages.mjs).
    const even = copy(done), many = copy(done)
    even.finished[0].winners = [0, 1]
    assert.match(summaryOf(even), /^Letzte Partie: Unentschieden mit \d+ Punkten$/)
    many.finished[0].players.push(copy(many.finished[0].players[0])); many.finished[0].winners = [0, 1]
    assert.match(summaryOf(many), /^Letzte Partie: Anna und Beat gewinnen mit \d+ Punkten$/)
    assert.equal(summaryOf(putGame(emptyShelf(), null, begin(chapterGame('markt', { name: 'Anna' })), NOW)), 'Runde 1 von 8, Anna am Zug, Kapitel 2: Der Weg zum Markt')
    assert.equal(summaryOf(putGame(emptyShelf(), null, begin(dayGame('2026-12-28', { name: 'Anna' })), NOW)), 'Runde 1 von 10, Anna am Zug, Karte vom 28. Dezember 2026')
})

// A WeakMap makes Qt 6.10.3 crash during garbage collection; everything else is missing there.
test('Die Regeln verwenden nichts, was Qt 6.10.3 nicht kann', () => {
    const folder = new URL('../../modules/ch.paperhub.landmarken/rules/', import.meta.url), files = fs.readdirSync(folder)
    assert.ok(files.length > 15)
    for (const name of files) {
        const code = fs.readFileSync(new URL(name, folder), 'utf8').replace(/\/\/.*$/gm, '')
        assert.doesNotMatch(code, /Weak(Map|Set|Ref)|\{\s*\.\.\.|\?\?=|\|\|=|&&=|\.(at|flat|flatMap|findLast|findLastIndex|replaceAll|trimEnd|trimStart)\(|Object\.(fromEntries|hasOwn)\(|structuredClone|setTimeout|Intl\.|catch\s*\{|\basync\b|\bawait\b|\\p\{|\(\?</, name)
    }
})
