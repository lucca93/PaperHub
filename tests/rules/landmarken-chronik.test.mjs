// LANDMARKS: Chronicle, Map of the Day, badges of honour and hints.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BALANCE } from '../../modules/ch.paperhub.landmarken/rules/balance.mjs'
import { BUILDINGS } from '../../modules/ch.paperhub.landmarken/rules/buildings.mjs'
import { CHARACTERS, COATS } from '../../modules/ch.paperhub.landmarken/rules/characters.mjs'
import { WORKS } from '../../modules/ch.paperhub.landmarken/rules/works.mjs'
import { BOOKS, CHAPTERS, chapterById, chapterGame, chapterTitle, closing, goalsOf, isOpen, nextGoal, notesAdvice, sealsOf, tableOf } from '../../modules/ch.paperhub.landmarken/rules/chronicle.mjs'
import { dayGame, dayKey, dayTitle, isDay, monthBeside, monthOf, monthTitle, weekdayOf } from '../../modules/ch.paperhub.landmarken/rules/daily.mjs'
import { HONORS, honorById, honorsFor } from '../../modules/ch.paperhub.landmarken/rules/honors.mjs'
import { LESSON_IDS, lessonFor } from '../../modules/ch.paperhub.landmarken/rules/lessons.mjs'
import { createBoard } from '../../modules/ch.paperhub.landmarken/rules/board.mjs'
import { orderById } from '../../modules/ch.paperhub.landmarken/rules/orders.mjs'
import { createRandom } from '../../modules/ch.paperhub.landmarken/rules/deck.mjs'
import { apply, buildOptions, income, newGame, placements, progress, storeLimitOf, tradePlan } from '../../modules/ch.paperhub.landmarken/rules/engine.mjs'
import { emptyShelf, finishGame, parseShelf, putGame, readState, writeShelf } from '../../modules/ch.paperhub.landmarken/rules/save.mjs'
import { chapterNote, ruleText } from '../../modules/ch.paperhub.landmarken/parts/pages.mjs'
import { LENGTH_IDS, SCENARIO_IDS, freeze, playOut, randomAction, start, withTiles } from './landmarken-hilfe.mjs'

const NOW = 1790000000000
const copy = value => JSON.parse(JSON.stringify(value))
const begin = game => newGame({ ...game.setup, players: game.players }, game.seed)
const FIGURES = CHARACTERS.map(one => one.id), COAT_IDS = COATS.map(one => one.id), MEDALS = ['krone', 'karte', 'burg', 'handel', 'natur', 'stadt', 'buch', 'zeit', 'figuren', 'werk', 'landmarke', 'stern']
const isSentence = text => /^[«A-ZÄÖÜ0-9].*[.?]$/.test(text) && !/[ß!"]|undefined|NaN|\s\s/.test(text)

// Send a finished game through the store
function finish(shelf, state, now = NOW) { const put = putGame(shelf, null, state, now); return finishGame(put, put.active, now) }

// ---- Chronicle ----

test('Chronik: drei Bücher zu sechs Kapiteln, vollständig und sauber geschrieben', () => {
    assert.deepEqual(BOOKS.map(book => [book.id, book.name]), [[1, 'Lehrjahre'], [2, 'Wanderjahre'], [3, 'Fürstenjahre']])
    assert.equal(CHAPTERS.length, 18)
    assert.deepEqual(BOOKS.map(book => CHAPTERS.filter(chapter => chapter.book === book.id).length), [6, 6, 6])
    for (const list of [CHAPTERS.map(one => one.id), CHAPTERS.map(one => one.name), CHAPTERS.map(one => one.seed), CHAPTERS.map(one => one.story), CHAPTERS.flatMap(one => one.endings)]) assert.equal(new Set(list).size, list.length)
    CHAPTERS.forEach((chapter, at) => {
        assert.deepEqual([chapter.number, chapter.book], [at + 1, Math.floor(at / 6) + 1])
        assert.match(chapter.id, /^[a-z]+$/, 'keine Zahl, sonst ordnet JSON die Einträge um')
        assert.ok(FIGURES.includes(chapter.teller))
        assert.ok(isSentence(chapter.story) && chapter.story.length <= 180, chapter.story.length + ': ' + chapter.story)
        assert.ok(chapter.story.match(/[.?](?= |$)/g).length <= 4)
        assert.equal(chapter.goals.length, 3)
        assert.equal(new Set(chapter.goals.map(goal => goal.text)).size, 3)
        for (const goal of chapter.goals) assert.ok(isSentence(goal.text) && goal.need >= 1 && goal.text.length <= 110, goal.text)
        assert.equal(chapter.endings.length, 3)
        for (const text of chapter.endings) assert.ok(isSentence(text) && text.length <= 100, text)
        assert.deepEqual(chapter.players[0], { kind: 'mensch' })
        const rivals = chapter.players.slice(1)
        assert.ok(rivals.length >= 1 && rivals.length <= 3 && rivals.every(one => one.kind === 'computer' && FIGURES.includes(one.character)))
        assert.equal(new Set(rivals.map(one => one.character)).size, rivals.length)
        for (const id of chapter.limits.buildings || []) assert.ok(BUILDINGS.some(kind => kind.id === id))
        for (const id of chapter.limits.works || []) { const work = WORKS.find(one => one.id === id); assert.ok(chapter.setup.works && (!work.scenarios || work.scenarios.includes(chapter.setup.scenario)), chapter.id + ' ' + id) }
    })
    assert.ok(CHAPTERS.every(chapter => chapter.needs.length === 3))
    // Book 1 introduces, book 2 brings a different landscape against masters in each chapter, book 3 a prince everywhere.
    assert.deepEqual(CHAPTERS.slice(6, 12).map(chapter => chapter.setup.scenario).sort(), SCENARIO_IDS.filter(id => id !== 'koenigreich').sort())
    assert.ok(CHAPTERS.slice(6, 12).every(chapter => chapter.setup.length === 'mittel' && chapter.players.slice(1).every(one => one.level === 'meister')))
    assert.ok(CHAPTERS.slice(12).every(chapter => chapter.players.some(one => one.level === 'fuerst')))
    assert.deepEqual([CHAPTERS[17].setup.scenario, CHAPTERS[17].setup.length], ['koenigreich', 'lang'])
    assert.deepEqual([chapterTitle('markt'), chapterTitle('nichts'), chapterById('toString'), chapterById(3)], ['Kapitel 2: Der Weg zum Markt', '', null, null])
})

test('Die Zahlen der Ziele stehen beim Kapitel', () => {
    const feld = chapterById('feld'), kept = feld.needs
    feld.needs = [4, 3, 31]
    assert.deepEqual(chapterById('feld').goals.map(goal => [goal.text, goal.need]), [['Besitze 4 Gebäude.', 4], ['Besitze Bauernhof, Sägewerk und Steinbruch.', 3], ['Erreiche 31 Punkte.', 31]])
    feld.needs = kept
})

test('Ein Kapitel beginnt mit jeder Figur und jedem Wappen gleich', () => {
    for (const chapter of CHAPTERS) {
        const usual = begin(chapterGame(chapter.id, { name: 'Anna' }))
        for (let n = 0; n < 36; n++) {
            const person = { name: 'Anna', character: FIGURES[n % 6], coat: COAT_IDS[Math.floor(n / 6)] }, game = chapterGame(chapter.id, person), state = begin(game)
            assert.deepEqual(state.players.map(({ name, coat, kind, character, level }) => ({ name, coat, kind, character, level })), game.players, 'newGame muss nichts mehr ersetzen')
            assert.deepEqual([state.players[0].coat, state.players[0].kind, state.setup.chapter, state.setup.day], [person.coat, 'mensch', chapter.id, null])
            assert.deepEqual(state.players.slice(1).map(one => [one.character, one.level]), chapter.players.slice(1).map(one => [one.character, one.level]))
            if (!chapter.players.some(one => one.character === person.character)) assert.equal(state.players[0].character, person.character)
            assert.deepEqual([state.stack, state.display, state.works, state.orders], [usual.stack, usual.display, usual.works, usual.orders], 'gleiche Karte für alle')
        }
        const goals = goalsOf(usual)
        assert.ok(goals.length === 3 && goals.every(goal => !goal.done && goal.have < goal.need), chapter.id)
        assert.deepEqual(goals.map(goal => goal.text), chapter.goals.map(goal => goal.text))
        assert.ok(chapterGame(chapter.id).players[0].character)
    }
    assert.equal(chapterGame('nichts', {}), null)
    assert.deepEqual(goalsOf(start(1)), [])
    assert.deepEqual(tableOf({ coat: 'turm' }, [{ character: 'konrad', level: 'meister' }]).map(one => [one.name, one.coat, one.character]), [['', 'turm', 'kunigunde'], ['Konrad', 'hirsch', 'konrad']])
})

test('Jedes Kapitel läuft durch, und Speichern dazwischen ändert nichts', () => {
    for (const chapter of CHAPTERS) {
        let shelf = putGame(emptyShelf(), null, freeze(begin(chapterGame(chapter.id, { name: 'Anna', coat: 'sonne', character: 'wendel' }))), NOW), last = null
        const allowed = chapter.limits.buildings || BUILDINGS.map(kind => kind.id), rounds = chapter.limits.rounds || BALANCE.rounds[chapter.setup.length]
        const end = playOut(shelf.games[0].state, chapter.seed, (before, action, answer) => {
            if (action.type !== 'ende' || answer.state.phase !== 'ende' && answer.state.turn % 5) return
            shelf = putGame(shelf, shelf.active, answer.state, NOW)
            const text = writeShelf(shelf), read = parseShelf(text)
            assert.equal(read.repaired, false)
            assert.equal(writeShelf(read.shelf), text)
            assert.equal(read.shelf.games[0].state.setup.chapter, chapter.id)
            last = goalsOf(answer.state)
            assert.ok(last.every(goal => goal.have >= 0 && goal.have <= goal.need && goal.done === (goal.have === goal.need)), JSON.stringify(last))
        })
        assert.deepEqual([end.phase, end.round, end.rounds], ['ende', rounds, rounds])
        for (const entry of end.tiles) if (entry.building) assert.ok(allowed.includes(entry.building.kind) || end.works.some(work => work.id === entry.building.kind))
        for (const order of end.orders.concat(...end.players.map(player => player.orders))) for (const kind of orderById(order.id).builds || []) assert.ok(allowed.includes(kind), chapter.id + ': Der Auftrag ' + order.id + ' verlangt ein verbotenes Gebäude')
        shelf = finishGame(shelf, shelf.active, NOW)
        const seals = last.map(goal => goal.done)
        assert.deepEqual(shelf.chronicle[chapter.id], { seals, alone: seals, points: end.players[0].points })
        assert.deepEqual([shelf.finished[0].chapter, shelf.finished[0].news.seals], [chapter.id, [0, 1, 2].filter(n => seals[n])])
        assert.equal(parseShelf(writeShelf(shelf)).repaired, false)
    }
})

// A map on which everything succeeds: market road with own settlements, large forest, large mountains, a closed grove.
function dream(state) {
    const list = []
    for (let x = 0; x < 15; x++) list.push([x < 14 ? 'landstrasse' : 'strassenkurve', x, 0, x < 14 ? 1 : 2, ['stadt', 'dorf', 'handelsposten', 'hafen'][x % 4], 0])
    for (let y = 1; y < 5; y++) list.push(['landstrasse', 14, y, 0, 'dorf', 0])
    for (let x = 0; x < 14; x++) list.push(['blumenwiese', x, 1, 0, ['hof', 'muehle', 'hof', 'saegewerk', 'steinbruch', 'burg', 'dorf'][x % 7], 0])
    list.push(['kornfeld', 6, 2, 0, 'hof', 0])
    for (let y = 3; y < 7; y++) for (let x = 0; x < 4; x++) list.push(['tiefwald', x, y, 0, x ? null : 'burg', 0])
    for (let y = 3; y < 7; y++) for (let x = 6; x < 10; x++) list.push(['hochgebirge', x, y, 0, x > 6 ? null : 'burg', 0])
    list.push(['waldrand', 12, 3, 2, 'saegewerk', 0], ['waldstreifen', 12, 4, 0, null, 0], ['waldrand', 12, 5, 0, null, 0])
    const best = withTiles(copy(state), list)
    best.tiles.forEach(entry => { entry.by = 0; entry.turn = 1; if (entry.building) entry.building.turn = 1 })
    const player = best.players[0], route = { a: 0, b: 6, length: 7, path: [0, 1, 2, 3, 4, 5, 6], turn: 1, players: [0], points: [9] }
    for (const rubric in player.tally) player.tally[rubric] = 60
    player.points = 60 * 9
    player.orders.forEach(order => { order.done = true })
    best.orders.forEach(order => { order.done = [0]; order.rounds = [1] })
    best.works = best.works.map(work => ({ id: work.id, owner: 0, turn: 1 }))
    best.works.forEach((work, at) => { best.tiles[at].building.kind = work.id })
    best.routes = [...Array(12)].map((_, n) => ({ kind: n % 2 ? 'wasser' : 'strasse', ...route }))
    best.areas = [{ key: 1, kind: 'F', size: 3, open: false, turn: 1, players: [0], points: [6] }]
    best.phase = 'ende'
    best.result = { ranking: best.players.map((_, seat) => [seat]), winners: [0] }
    return best
}

test('Jedes Ziel lässt sich erreichen und fällt ohne eigene Leistung nicht zu', () => {
    for (const chapter of CHAPTERS) {
        const state = begin(chapterGame(chapter.id, {})), best = dream(state)
        assert.deepEqual(goalsOf(best).map(goal => goal.done), [true, true, true], chapter.id + ' ' + JSON.stringify(goalsOf(best)))
        // The same map in someone else's hands fulfils nothing.
        const other = copy(best)
        other.tiles.forEach(entry => { entry.by = 1; if (entry.building) entry.building.owner = 1 })
        other.players[1] = { ...other.players[1], tally: best.players[0].tally, points: best.players[0].points }
        other.players[0] = { ...other.players[0], tally: state.players[0].tally, points: 0, orders: state.players[0].orders }
        for (const list of [other.routes, other.areas]) list.forEach(entry => { entry.players = [1] })
        other.orders.forEach(order => { order.done = [1] })
        other.works.forEach(work => { work.owner = 1 })
        other.result.winners = [1]
        assert.deepEqual(goalsOf(other).map(goal => goal.have), [0, 0, 0], chapter.id)
    }
})

test('Besondere Ziele zählen genau, was sie sagen', () => {
    const value = (id, n, state) => chapterById(id).goals[n].have(state, 0, createBoard(state.tiles))
    const frame = begin(chapterGame('boten', {}))
    // first: also whoever catches up in the same round
    frame.orders.forEach((order, n) => { order.done = [[1, 0], [0], [2, 0], [1], []][n]; order.rounds = [[2, 2], [4], [2, 3], [1], []][n] })
    assert.deepEqual([value('boten', 0, frame), value('boten', 1, frame)], [3, 2])
    // Buildings in the first rounds: the turn counts, not the tile
    const early = withTiles(begin(chapterGame('speicher', {})), [['kornfeld', 7, 7, 0, 'hof', 0], ['kornfeld', 8, 7, 0, 'hof', 0], ['kornfeld', 9, 7, 0, 'hof', 1], ['kornfeld', 6, 7, 0, 'hof', 0]])
    early.tiles.forEach((entry, at) => { entry.building.turn = [8, 10, 1, 9][at] })
    assert.equal(value('speicher', 0, early), 2, 'zu zweit enden fünf Runden mit Zug 9')
    early.tiles[1].building = { kind: 'stadt', owner: 0, turn: 20, first: 6 }
    assert.equal(value('speicher', 0, early), 3, 'ein früh gebautes Dorf zählt auch als Stadt')
    // more than the other figure, a tie is not enough
    const rival = begin(chapterGame('pass', {}))
    for (const [own, other, expected] of [[0, 0, 0], [5, 5, 0], [6, 5, 1], [0, 3, 0]]) {
        rival.players[0].tally.gebiete = own; rival.players[1].tally.gebiete = other
        assert.equal(value('pass', 2, rival), expected)
    }
    // Closing counts for the player who placed the last tile of the region, even without a building in it
    const closes = answer => answer.items.some(item => item.kind === 'schliessen'), closed = [0, 0]
    for (let seed = 0; seed < 14; seed++) {
        const random = createRandom(seed), sums = [0, 0]
        let state = start(seed, { scenario: 'forst' })
        while (state.phase !== 'ende') {
            const seat = state.current, answer = state.phase === 'legen' && allLays(state).find(closes) || apply(state, randomAction(state, random))
            sums[seat] += answer.items.filter(item => item.kind === 'schliessen').length
            state = answer.state
        }
        for (const seat of [0, 1]) {
            assert.equal(chapterById('forst').goals[1].have(state, seat, createBoard(state.tiles)), sums[seat])
            closed[seat] += sums[seat]
        }
    }
    assert.ok(closed[0] > 1 && closed[1] > 1, String(closed))
})

test('Fortschritt: öffnen, nächstes Ziel, Schlusssatz', () => {
    const shelf = emptyShelf(), give = (id, seals) => { shelf.chronicle[id] = { seals, alone: seals, points: 1 } }
    assert.deepEqual(CHAPTERS.filter(chapter => isOpen(shelf, chapter.id)).map(chapter => chapter.id), ['feld'])
    assert.deepEqual(nextGoal(shelf), { chapter: 'feld', text: 'Besitze 3 Gebäude.' })
    give('feld', [false, false, false])
    assert.equal(isOpen(shelf, 'markt'), false, 'gespielt genügt nicht')
    give('feld', [false, true, false])
    assert.deepEqual([isOpen(shelf, 'markt'), isOpen(shelf, 'wald'), nextGoal(shelf).chapter], [true, false, 'markt'])
    give('stadtrecht', [true, false, false])
    assert.deepEqual([isOpen(shelf, 'stadtrecht'), isOpen(shelf, 'wetter'), isOpen(shelf, 'wald')], [true, true, false], 'ein Siegel hält sein Kapitel offen')
    for (const chapter of CHAPTERS) give(chapter.id, [true, chapter.id !== 'pass', true])
    assert.deepEqual(nextGoal(shelf), { chapter: 'pass', text: chapterById('pass').goals[1].text })
    give('pass', [true, true, true])
    assert.equal(nextGoal(shelf), null)
    assert.deepEqual([sealsOf(shelf, 'toString'), isOpen(shelf, 'nichts')], [[false, false, false], false])
    const ends = chapterById('krone').endings
    assert.deepEqual([[false, false, false], [false, true, false], [true, false, true], [true, true, true]].map(seals => ends.indexOf(closing('krone', seals))), [0, 1, 1, 2])
    assert.equal(closing('nichts', []), '')
    assert.deepEqual([notesAdvice({ chapter: 'wetter' }), notesAdvice({ chapter: 'gabe' }), notesAdvice({ chapter: null })], [false, true, true])
})

test('Ein Kapitel mit anderem Gegner oder anderen Schaltern wird zur freien Partie und bleibt spielbar', () => {
    const state = playOutSome(begin(chapterGame('markt', {})), 9)
    const changes = [raw => { raw.players[1].character = 'vreni' }, raw => { raw.setup.length = 'mittel' }, raw => { raw.setup.works = true }, raw => { raw.setup.chapter = 'feldweg' }, raw => { raw.setup.chapter = { x: 1 } }]
    assert.equal(readState(copy(state)).setup.chapter, 'markt')
    for (const change of changes) {
        const raw = copy(state)
        change(raw)
        const read = readState(raw)
        assert.deepEqual([read.setup.chapter, read.rounds], [null, 8])
        assert.equal(playOut(read, 3).phase, 'ende')
        const shelf = finish(emptyShelf(), playOut(read, 3))
        assert.deepEqual([shelf.chronicle, shelf.best], [{}, {}], 'acht Runden geben keinen Bestwert')
    }
})

function playOutSome(state, turns) {
    const random = createRandom(turns)
    while (state.turn < turns) state = apply(state, randomAction(state, random)).state
    return state
}

test('Kapitelblatt: was neu ist und die Sonderregel, die dort wirklich gilt', () => {
    for (const chapter of CHAPTERS) {
        const note = chapterNote(chapter)
        assert.ok(note === '' ? !chapter.adds && chapter.setup.scenario === 'koenigreich' : isSentence(note) && note.length <= 150, chapter.id + ': ' + note)
        if (chapter.id !== 'frieden') assert.equal(note.includes('Sonderregel: '), chapter.setup.scenario !== 'koenigreich', note)
    }
    assert.equal(chapterNote(chapterById('wald')), 'Neu: Burg, Einfluss und Gebiete. Sonderregel: Wer einen Wald schliesst, erhält 6 Punkte statt ' + BALANCE.areaClose + '.')
    // Under the castle truce, "castles cost 1 stone less" would be wrong.
    assert.deepEqual([chapterNote(chapterById('frieden')), ruleText(chapterGame('frieden', {}).setup)], Array(2).fill('In diesem Kapitel gibt es keine Burgen.'))
    assert.match(ruleText({ scenario: 'alpen', chapter: null }), /^Sonderregel: Burgen kosten .+ weniger\.$/)
    assert.equal(ruleText({ scenario: 'koenigreich', chapter: null }), '')
})

// ---- Map of the Day ----

test('Kalender: jeder Tag von 2026 bis 2099 stimmt mit dem gregorianischen Kalender überein', () => {
    const names = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
    let count = 0
    for (let time = Date.UTC(2026, 0, 1); time < Date.UTC(2100, 0, 1); time += 86400000) {
        const date = new Date(time), key = date.toISOString().slice(0, 10)
        if (!isDay(key) || weekdayOf(key) !== (date.getUTCDay() + 6) % 7) assert.fail(key)
        if (count % 13 === 0) assert.ok(dayTitle(key).startsWith(names[date.getUTCDay()] + ', ' + date.getUTCDate() + '. ') && dayTitle(key).endsWith(' ' + date.getUTCFullYear()))
        count++
    }
    assert.equal(count, 27028)
    assert.equal(dayTitle('2026-12-28'), 'Montag, 28. Dezember 2026')
    assert.equal(dayTitle('2028-02-29'), 'Dienstag, 29. Februar 2028')
    for (const wrong of ['2025-12-31', '2100-01-01', '1970-01-01', '2026-02-30', '2027-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-01-00', '2026-1-1', ' 2026-01-01', '2026-01-01T00:00', '', null, undefined, 20260101, {}, [], NaN]) {
        assert.equal(isDay(wrong), false, String(wrong))
        assert.deepEqual([dayTitle(wrong), dayGame(wrong, {}), monthOf(wrong), monthTitle(wrong), monthBeside(wrong, 1)], ['', null, [], '', null])
    }
})

test('Der Tag folgt der Ortszeit, auch um Mitternacht und bei Zeitumstellung', () => {
    assert.equal(dayKey(new Date(2026, 11, 28, 23, 59, 59, 999)), '2026-12-28')
    assert.equal(dayKey(new Date(2026, 11, 29, 0, 0, 0)), '2026-12-29')
    assert.equal(dayKey(new Date(2026, 11, 29, 0, 30)), '2026-12-29')
    assert.equal(dayKey(new Date(2026, 2, 29, 2, 30)), '2026-03-29')
    assert.equal(dayKey(new Date(2026, 9, 25, 2, 30)), '2026-10-25')
    assert.equal(dayKey(new Date(2031, 0, 1)), '2031-01-01')
    // Tampered clock: a text yes, a day no
    for (const date of [new Date(0), new Date(NaN), new Date(2025, 5, 1), new Date(2120, 0, 1)]) assert.equal(isDay(dayKey(date)), false)
})

test('Monatsseite', () => {
    const month = monthOf('2026-12-28')
    assert.deepEqual([month.length, month[0], month[27]], [31, { key: '2026-12-01', day: 1, weekday: 1 }, { key: '2026-12-28', day: 28, weekday: 0 }])
    assert.deepEqual([monthOf('2028-02-10').length, monthOf('2027-02-10').length, monthOf('2027-04-01').length], [29, 28, 30])
    assert.deepEqual([monthTitle('2026-03-05'), monthBeside('2026-12-28', 1), monthBeside('2027-01-31', -1), monthBeside('2026-01-20', -1), monthBeside('2099-12-01', 1)], ['März 2026', '2027-01-01', '2026-12-01', null, null])
})

const DAYS = (from, count) => [...Array(count)].map((_, n) => new Date(Date.UTC(2026, 0, 1 + from + n)).toISOString().slice(0, 10))

test('Aus dem Datum folgt für alle dieselbe Karte', () => {
    const persons = [{}, { name: 'Anna', coat: 'eule', character: 'konrad' }, { name: 'Beat', coat: 'fisch', character: 'jakob' }]
    const seen = { scenarios: {}, figures: {}, seeds: new Set() }
    let before = null
    const days = DAYS(0, 7 * 60)
    days.forEach(key => {
        const [game, second, third] = persons.map(person => dayGame(key, person)), weekday = weekdayOf(key), rivals = game.players.slice(1)
        for (const other of [second, third]) {
            assert.deepEqual([other.setup, other.seed, other.players.slice(1).map(one => [one.name, one.character, one.level])], [game.setup, game.seed, rivals.map(one => [one.name, one.character, one.level])])
            if (game.setup.gifts) assert.equal(other.players[0].character, game.players[0].character, 'mit Gaben ist auch die Figur vorgegeben')
        }
        assert.deepEqual([game.setup.chapter, game.setup.day, game.players[0].kind], [null, key, 'mensch'])
        assert.notEqual(game.setup.scenario, before, 'nie zweimal nacheinander dieselbe Landschaft: ' + key)
        before = game.setup.scenario
        assert.ok(game.setup.length !== 'lang' && game.seed >= 0 && game.seed < 4294967296 && Math.floor(game.seed) === game.seed)
        if (weekday === 0) assert.deepEqual([game.setup.length, rivals.map(one => one.level), game.setup.events], ['kurz', ['lehrling'], false], 'Montag ist gemütlich')
        if (weekday === 6) assert.ok(rivals.some(one => one.level === 'fuerst') && game.setup.length === 'mittel', 'Sonntag ist anspruchsvoll')
        const week = Math.floor(days.indexOf(key) / 7)
        seen.scenarios[game.setup.scenario] = (seen.scenarios[game.setup.scenario] || 0) + 1
        if (game.setup.gifts) seen.figures[game.players[0].character] = (seen.figures[game.players[0].character] || 0) + 1
        seen.seeds.add(game.seed)
        assert.ok(week >= 0)
    })
    assert.equal(seen.seeds.size, days.length)
    for (const id of SCENARIO_IDS) assert.ok(Math.abs(seen.scenarios[id] - 60) <= 1, 'jede Woche jede Landschaft: ' + JSON.stringify(seen.scenarios))
    for (const id of FIGURES) assert.ok(seen.figures[id] >= 15, JSON.stringify(seen.figures))
    for (let monday = 4; monday < 7 * 50; monday += 7) assert.equal(new Set(DAYS(monday, 7).map(key => dayGame(key, {}).setup.scenario)).size, 7)
})

test('Sechzig Tage laufen durch und kommen aus der Datei gleich zurück', () => {
    let shelf = emptyShelf()
    DAYS(330, 60).forEach((key, n) => {
        const state = begin(dayGame(key, { name: 'Anna', coat: COAT_IDS[n % 6], character: FIGURES[n % 6] }))
        shelf = putGame(shelf, null, state, NOW + n)
        const id = shelf.active, end = playOut(state, n, (before, action, answer) => {
            if (action.type !== 'ende' || answer.state.turn % 15 !== n % 15) return
            shelf = putGame(shelf, id, answer.state, NOW + n)
            const text = writeShelf(shelf), read = parseShelf(text)
            assert.deepEqual([read.repaired, read.shelf.games.length, read.shelf.games[0].state.setup.day], [false, 1, key])
            shelf = read.shelf
        })
        shelf = finishGame(putGame(shelf, id, end, NOW + n), id, NOW + n)
        const result = { points: end.players[0].points, won: end.result.winners.includes(0), advised: false }
        assert.deepEqual(shelf.days[key], { first: result, best: result, plays: 1 })
    })
    assert.deepEqual([Object.keys(shelf.days).length, shelf.stats.games, shelf.games.length], [60, 60, 0])
    assert.ok(honorsFor(shelf).find(honor => honor.id === 'tage').at)
})

// ---- Badges of honour ----

test('Ehrenzeichen: vierundzwanzig, je Medaille zwei', () => {
    assert.equal(HONORS.length, 24)
    assert.equal(new Set(HONORS.map(honor => honor.id)).size, 24)
    assert.equal(new Set(HONORS.map(honor => honor.name)).size, 24)
    for (const medal of MEDALS) assert.equal(HONORS.filter(honor => honor.medal === medal).length, 2, medal)
    for (const honor of HONORS) assert.ok(isSentence(honor.text) && honor.text.length <= 120 && /^[a-z]+$/.test(honor.id), honor.text)
    const rows = honorsFor(emptyShelf())
    assert.ok(rows.every(row => row.at === null && row.have === 0 && row.need >= 1))
    assert.deepEqual(rows.find(row => row.id === 'landschaften'), { id: 'landschaften', name: 'Weit gereist', text: 'Beende in jeder der 7 Landschaften eine Partie.', medal: 'karte', at: null, have: 0, need: 7 })
    assert.deepEqual([honorById('punkte').medal, honorById('toString'), honorById(1)], ['stern', null, null])
})

// Finished free game to adapt: Anna against computer, otherwise without any achievement
function finished(options, change) {
    const state = copy(start(5, { length: 'kurz', characters: options && options.characters, works: true, ...options }))
    state.phase = 'ende'
    state.placed = null
    state.result = { ranking: state.players.map((_, seat) => [state.players.length - 1 - seat]), winners: [state.players.length - 1] }
    if (change) change(state)
    return state
}
const win = state => { state.result = { ranking: state.players.map((_, seat) => [seat]), winners: [0] } }
const own = (state, kinds) => { state.tiles = withTiles(state, kinds.map((kind, n) => ['landstrasse', n * 2 % 14, Math.floor(n / 7) * 2, 0, kind, 0])).tiles }

test('Jedes Ehrenzeichen lässt sich erhalten, und zwar nur durch das, was es sagt', () => {
    const chapters = ids => { let shelf = emptyShelf(); for (const id of ids) shelf = finish(shelf, dream(begin(chapterGame(id, {})))); return shelf }
    const inBook = book => CHAPTERS.filter(chapter => chapter.book === book).map(chapter => chapter.id)
    const many = states => states.reduce((shelf, state) => finish(shelf, state), emptyShelf())
    const ways = {
        fuerst: () => many([finished({}, state => { win(state); state.players[1].level = 'fuerst'; own(state, ['burg', 'stadt', 'hafen']) })]),
        fuerstenjahre: () => chapters(inBook(3)),
        landschaften: () => many(SCENARIO_IDS.map(scenario => finished({ scenario }))),
        tage: () => many(DAYS(4, 7).map(key => finished({ day: key }))),
        burgen: () => many([finished({}, state => own(state, Array(5).fill('burg')))]),
        ohneburg: () => many([finished({}, state => { win(state); own(state, ['stadt', 'hafen']) })]),
        fernweg: () => many([finished({}, state => { state.routes = [{ kind: 'strasse', a: 1, b: 2, length: 7, path: [], turn: 1, players: [0], points: [9] }] })]),
        ohnehandel: () => many([finished({}, state => { win(state); own(state, ['burg', 'stadt']) })]),
        grosserwald: () => many([finished({}, state => { state.tiles = withTiles(state, [...Array(12)].map((_, n) => ['tiefwald', n % 4, Math.floor(n / 4), 0, n ? null : 'saegewerk', 0])).tiles })]),
        muehlen: () => many([finished({}, state => { state.players[0].tally.muehlen = 18 })]),
        vielfalt: () => many([finished({}, state => own(state, BUILDINGS.map(kind => kind.id)))]),
        dorfleben: () => many([finished({}, state => { win(state); own(state, ['dorf', 'dorf', 'dorf', 'burg', 'hafen']) })]),
        lehrjahre: () => chapters(inBook(1)),
        wanderjahre: () => chapters(inBook(2)),
        laengen: () => many(LENGTH_IDS.map(length => finished({ length }, state => { win(state); own(state, ['burg', 'stadt', 'hafen']) }))),
        wochentage: () => many(DAYS(20, 7).map(key => finished({ day: key }, state => { win(state); own(state, ['burg', 'stadt', 'hafen']) }))),
        figuren: () => many(FIGURES.map((figure, n) => finished({ characters: [figure, FIGURES[(n + 1) % 6]] }, state => { win(state); own(state, ['burg', 'stadt', 'hafen']) }))),
        tafel: () => many([finished({ players: 4 }, state => { win(state); own(state, ['burg', 'stadt', 'hafen']) })]),
        meisterwerke: () => many(WORKS.map(work => finished({}, state => { state.works = [{ id: work.id, owner: 0, turn: 1 }] }))),
        doppelwerk: () => many([finished({}, state => { state.works.slice(0, 2).forEach(work => { work.owner = 0; work.turn = 1 }) })]),
        landmarken: () => many([finished({}, state => { state.tiles = withTiles(state, [...Array(6)].map((_, n) => ['weiler', n * 2, 0, 0, 'dorf', 0])).tiles })]),
        auftraege: () => many([finished({}, state => { state.orders.forEach(order => { order.done = [1, 0]; order.rounds = [1, 2] }); state.players[0].orders.forEach(order => { order.done = true }) })]),
        punkte: () => many([finished({}, state => { state.players[0].points = BALANCE.honors.points.kurz })]),
        siegel: () => chapters(CHAPTERS.map(chapter => chapter.id))
    }
    assert.deepEqual(Object.keys(ways), HONORS.map(honor => honor.id))
    // What may be added as well because it contains the same achievement
    const also = { landschaften: [], wochentage: ['tage'], siegel: ['lehrjahre', 'wanderjahre', 'fuerstenjahre', 'fuerst'], fuerstenjahre: ['fuerst'], tage: [] }
    for (const id in ways) {
        const shelf = ways[id](), got = Object.keys(shelf.honors)
        assert.ok(got.includes(id), id + ' fehlt, statt dessen ' + got)
        const extra = got.filter(other => other !== id && !(also[id] || []).includes(other) && honorById(other).check)
        assert.deepEqual(extra, [], id)
        assert.equal(shelf.honors[id], NOW)
        assert.ok(shelf.finished[0].news.honors.includes(id), 'die letzte Partie brachte es')
        assert.equal(honorsFor(shelf).find(row => row.id === id).at, NOW)
        // The same again brings nothing new, the time stays.
        const again = finish(shelf, finished({}), NOW + 5)
        assert.deepEqual([again.finished[0].news.honors.includes(id), again.honors[id]], [false, NOW])
    }
    assert.deepEqual(finish(emptyShelf(), finished({})).finished[0].news.honors, [], 'eine gewöhnliche Niederlage bringt keines')
})

test('Leistungen gelten weder mit Rat noch in Kapiteln, Wiederholungen oder gegen Gesellen', () => {
    const feat = change => finished({}, state => { win(state); own(state, ['stadt', 'hafen']); if (change) change(state) }), got = (state, shelf) => finish(shelf || emptyShelf(), state).finished[0].news.honors
    assert.deepEqual(got(feat()), ['ohneburg'])
    assert.deepEqual(got(feat(state => { state.advised = true })), [])
    assert.deepEqual(got(feat(state => { state.players[1].level = 'geselle' })), [])
    assert.deepEqual(got(feat(state => { state.players[1].kind = 'mensch'; state.players[1].level = null })), [], 'zwei Menschen')
    const chapter = dream(begin(chapterGame('pass', {})))
    chapter.tiles.forEach(entry => { if (entry.building && entry.building.kind === 'burg') entry.building.kind = 'hof' })
    assert.deepEqual(got(chapter), [])
    const day = state => { state.setup.day = '2026-12-28' }, once = finish(emptyShelf(), finished({}, day))
    assert.deepEqual(got(feat(day), once), [], 'der zweite Versuch kennt den Stapel')
    assert.deepEqual(got(feat(day)), ['ohneburg'])
})

test('Ein erster Sieg zählt auch beim zweiten Versuch, jeder weitere nicht', () => {
    const played = (state, won) => { state.result = won ? { ranking: [[0], [1]], winners: [0] } : { ranking: [[1], [0]], winners: [1] }; return state }
    const attempt = (won, change) => { const state = dream(begin(chapterGame('speicher', { character: 'wendel' }))); if (change) change(state); return played(state, won) }, level = shelf => shelf.stats.levels.fuerst
    let shelf = finish(emptyShelf(), attempt(false))
    assert.deepEqual([level(shelf), shelf.stats.characters.wendel, shelf.stats.lengths.mittel], Array(3).fill({ played: 1, won: 0 }))
    assert.deepEqual(level(finish(shelf, attempt(false))), { played: 1, won: 0 }, 'eine zweite Niederlage zählt nicht')
    assert.deepEqual(level(finish(shelf, attempt(true, state => { state.advised = true }))), { played: 1, won: 0 }, 'mit Rat auch nicht')
    shelf = finish(shelf, attempt(true))
    assert.deepEqual([level(shelf), shelf.stats.characters.wendel, shelf.stats.lengths.mittel], Array(3).fill({ played: 2, won: 1 }))
    assert.ok(shelf.finished[0].news.honors.includes('fuerst'), '«Fürstlich» kommt mit dem ersten Sieg')
    assert.deepEqual(level(finish(shelf, attempt(true))), { played: 2, won: 1 }, 'ein zweiter Sieg im selben Kapitel zählt nicht mehr')
    // Map of the Day: likewise
    const day = won => { const state = finished({ day: '2026-12-28', characters: ['vreni', 'jakob'] }); state.players[1].level = 'fuerst'; return played(state, won) }
    const once = finish(emptyShelf(), day(false)), twice = finish(once, day(true)), more = finish(twice, day(true))
    assert.deepEqual([once, twice, more].map(level), [{ played: 1, won: 0 }, { played: 2, won: 1 }, { played: 2, won: 1 }])
    assert.ok(twice.finished[0].news.honors.includes('fuerst'))
})

test('Bank: Der Hinweis nennt den Kurs, der gerade gilt', () => {
    const seen = LESSON_IDS.filter(id => id !== 'bank'), texts = new Set()
    for (let seed = 0; seed < 12; seed++) for (const gifts of [false, true]) playOut(start(seed, { gifts, events: true, characters: ['jakob', 'vreni'] }), seed, (before, action, answer) => {
        const now = answer.state
        if (now.phase === 'ende' || now.current !== 0) return
        for (const event of [now.event, 'markt']) { const lesson = lessonFor({ ...now, event }, 0, seen); if (lesson) { assert.ok(isSentence(lesson.text) && lesson.text.length <= 190, lesson.text); texts.add(lesson.text) } }
    })
    assert.ok(![...texts].some(text => /nimmt 1 /.test(text)), [...texts].join(' | '))
    assert.ok([...texts].some(text => /nimmt 3 gleiche Rohstoffe und gibt dir 1 anderen dafür\.$/.test(text)) && [...texts].some(text => /Dein erster Tausch im Zug kostet nur 1 Rohstoff\.$/.test(text)), [...texts].join(' | '))
})

// ---- Hints ----

// Plays like teach() in Main.qml: asks at the start of the turn and after placing. A second one must just belong to building.
function lessonsIn(state, seed, seen, shown) {
    let asked = -1, late = false
    const ask = now => {
        const second = asked === now.turn
        if (now.current !== 0 || second && (late || now.phase !== 'bauen')) return
        const text = JSON.stringify(now), lesson = lessonFor(now, 0, seen, second)
        assert.equal(JSON.stringify(now), text, 'fragen ändert nichts')
        if (!lesson) return
        assert.ok(isSentence(lesson.text) && lesson.text.length <= 190 && !seen.includes(lesson.id), lesson.text)
        if (second) assert.ok(['bauen', 'bank', 'einfluss'].includes(lesson.id), lesson.id)
        asked = now.turn
        late = now.phase === 'bauen'
        seen.push(lesson.id)
        shown(lesson, now, second)
    }
    ask(state)
    return playOut(state, seed, (before, action, answer) => { if (answer.state.phase !== 'ende') ask(answer.state) })
}

// Verified independently: the hint tells the truth at that moment.
const allLays = state => [0, 1, 2, 'merk'].flatMap(slot => placements(state, slot).flatMap(spot => spot.rots.map(rot => apply(state, { type: 'legen', slot, rot, x: spot.x, y: spot.y }))))
const PROOF = {
    legen: state => state.turn === 0,
    schluss: state => state.round === state.rounds - 1,
    auftraege: (state, text) => { const all = progress(state, 0); return all.length > 0 && text.includes(' ' + all.length + ' Aufträge') && text.includes('bis zu ' + Math.max(BALANCE.orderFirst, BALANCE.orderOwn) + ' Punkte') },
    ereignis: (state, text) => { let now = state; while (now.round === state.round) now = apply(now, randomAction(now, createRandom(now.turn))).state; return now.event === state.nextEvent && text.includes('Nächste Runde') },
    gebiet: (state, text) => allLays(state).some(answer => {
        if (!answer.ok || !answer.items.some(item => item.kind === 'schliessen')) return false
        const gained = answer.state.players.map((player, seat) => player.tally.gebiete - state.players[seat].tally.gebiete), own = answer.items.some(item => item.kind === 'gebiet' && item.player === 0 && item.points)
        return gained.every(points => points <= gained[0]) && own === text.includes('erhältst du')
    }),
    route: state => allLays(state).some(answer => answer.items.some(item => item.kind === 'route' && item.player === 0)),
    werk: (state, text) => state.works.some(work => work.owner === null && text.includes(WORKS.find(one => one.id === work.id).name)),
    auftrag: (state, text) => progress(state, 0).some(order => !order.done && order.have === order.need - 1 && text.includes('«' + order.name + '»') && text.includes(order.text)),
    voll: state => income(state, 0).some((more, i) => more > 0 && state.players[0].goods[i] + more > storeLimitOf(state, 0)),
    merken: state => apply(state, { type: 'merken', slot: 0 }).ok,
    bauen: state => buildOptions(state).some(option => apply(state, { type: 'bauen', building: option.building, x: option.x, y: option.y }).ok),
    stadt: state => buildOptions(state).some(option => option.building === 'stadt' && !option.reason && (option.affordable || tradePlan(state, option.cost))),
    einfluss: state => buildOptions(state).some(option => option.building === 'burg' && !option.reason && (option.affordable || tradePlan(state, option.cost))),
    bank: state => { const open = buildOptions(state).filter(option => !option.reason); return !open.some(option => option.affordable) && open.some(option => tradePlan(state, option.cost)) }
}

test('Jeder Hinweis erscheint in echten Partien, im richtigen Moment und höchstens einer je Zugteil', () => {
    const counts = {}, games = 24
    let early = 0, orders = 0, free = 0
    for (let n = 0; n < games; n++) {
        const seen = [], state = n < 6 ? begin(chapterGame(CHAPTERS[n].id, {})) : start(n, { scenario: SCENARIO_IDS[n % 7], length: n % 2 ? 'mittel' : 'kurz', works: true, gifts: n % 3 === 0 })
        lessonsIn(state, n, seen, (lesson, now) => {
            assert.ok(PROOF[lesson.id](now, lesson.text), lesson.id + ': ' + lesson.text)
            counts[lesson.id] = (counts[lesson.id] || 0) + 1
            if (now.turn === 0) assert.equal(lesson.id, now.phase === 'legen' ? 'legen' : seen[1])
            if (now.turn === 0 && now.phase === 'bauen') early++
            if (n >= 6 && lesson.id === 'auftraege' && now.round <= 3) orders++
        })
        assert.equal(seen[0], 'legen')
        assert.ok(seen.includes('schluss'))
        assert.ok(['bauen', 'bank'].includes(seen[1]), 'zuerst wird das Bauen erklärt: ' + seen)
        if (n >= 6) free++
    }
    assert.ok(early >= games * 0.9, 'das Bauen wird im ersten Zug erklärt, vor dem ersten Bau: ' + early)
    assert.equal(orders, free, 'jede freie Partie sagt in den ersten drei Runden, dass es Aufträge gibt')
    assert.deepEqual(Object.keys(counts).sort(), Object.keys(PROOF).sort())
    assert.deepEqual(LESSON_IDS.slice().sort(), Object.keys(PROOF).sort())
    for (const id in counts) assert.ok(counts[id] >= 3, id + ': ' + counts[id] + ' von ' + games)
})

test('Hinweise: nichts doppelt, nichts im fremden Zug, nichts am Schluss', () => {
    const state = start(3)
    assert.equal(lessonFor(state, 1, []), null)
    assert.equal(lessonFor(state, 0, LESSON_IDS), null)
    assert.equal(lessonFor(state, 0, null).id, 'legen')
    assert.equal(lessonFor(playOut(start(3), 3), 1, []), null)
    let count = 0
    playOut(start(4, { length: 'mittel' }), 4, (before, action, answer) => { count++; if (answer.state.current === 0) assert.equal(lessonFor(answer.state, 0, LESSON_IDS), null) })
    assert.ok(count > 30)
})
