import test from 'node:test'
import assert from 'node:assert/strict'
import { createPosition, codeOf, START } from '../../modules/ch.paperhub.schach/rules/position.mjs'
import { createThinker } from '../../modules/ch.paperhub.schach/rules/thinker.mjs'
import { createMatch, REPEATS, QUIET_PLIES } from '../../modules/ch.paperhub.schach/rules/match.mjs'
import { figure, enPassant, castling } from '../../modules/ch.paperhub.schach/parts/diagrams.mjs'
import { OPPONENTS, line } from '../../modules/ch.paperhub.schach/rules/opponents.mjs'
import { LINES, bookMove } from '../../modules/ch.paperhub.schach/rules/book.mjs'

const state = p => [p.low, p.high, p.middle, p.end, p.phase, p.castle, p.ep, p.clock, p.side, p.kings.join(), p.board.join()].join(' ')
const playAll = (moves, wish) => {
    const match = createMatch(wish || { opponent: 'murmel', side: 0 })
    for (const code of moves.split(' ')) assert.ok(match.playCode(code), code)
    return match
}
const load = (moves, side) => {
    const match = createMatch({ opponent: 'rena', side: 0 })
    assert.ok(match.restore(JSON.stringify({ opponent: 'rena', side: side || 0, moves })))
    return match
}
// Calculates with a fixed number of positions so that the test gives the same result on every machine.
const solve = (order, nodes) => {
    const thinker = createThinker()
    thinker.begin(Object.assign({ moves: [], seed: 1, skill: { depth: 30, time: 60000, nodes, noise: 0 } }, order))
    for (;;) { const answer = thinker.step(1000); if (answer.done) return answer }
}

// Recognised reference numbers: all move sequences up to a given depth. They cover castling, en passant
// capture, promotion, pins and double check.
for (const [name, fen, depth, expected] of [
    ['Grundstellung', START, 4, 197281],
    ['Rochaden und Fesselungen', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['Schlagen im Vorbeigehen', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['Umwandlungen', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['Umwandlung mit Schach', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]]) {
    test('Zuggenerator: ' + name, () => {
        const p = createPosition()
        p.load(fen)
        const before = state(p)
        const count = left => {
            if (left === 0) return 1
            const moves = [], n = p.generate(moves, 0, false)
            let sum = 0
            for (let i = 0; i < n; i++) { if (p.make(moves[i])) sum += count(left - 1); p.unmake() }
            return sum
        }
        assert.equal(count(depth), expected)
        assert.equal(state(p), before, 'nach dem Zurücknehmen ist alles wie zuvor')
    })
}

test('Notation, Rochade und Umwandlung', () => {
    assert.deepEqual(playAll('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1').view().log, ['e4', 'e5', 'Sf3', 'Sc6', 'Lc4', 'Lc5', '0-0'])
    assert.deepEqual(playAll('e2e4 d7d5 e4d5 c7c6 d5c6 e7e5 c6b7 e5e4 b7a8n').view().log.slice(-1), ['bxa8S'])
    assert.equal(playAll('g1f3 d7d5 d2d3 d5d4 b1d2').view().log[4], 'Sbd2')
    const match = playAll('e2e4 a7a6 e4e5 d7d5')
    assert.ok(match.targets(36).some(target => target.to === 43 && target.capture), 'im Vorbeigehen')
    assert.ok(match.play(36, 43))
    assert.equal(match.view().board[35], 0, 'der geschlagene Bauer ist weg')
})

test('Ende der Partie wird erkannt', () => {
    const mate = playAll('e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7').view()
    assert.deepEqual([mate.reason, mate.result, mate.log[6], mate.over, mate.yours], ['matt', 1, 'Dxf7#', true, false])
    assert.equal(load('f2f3 e7e5 g2g4 d8h4').view().result, -1)
    assert.equal(load('f2f3 e7e5 g2g4 d8h4', 1).view().result, 1)
    assert.equal(playAll('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6').view().reason, 'patt')
    const again = playAll('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1')
    assert.equal(again.view().over, false)
    assert.ok(again.playCode('f6g8'))
    assert.deepEqual([again.view().reason, again.view().result], ['wiederholung', 0])
    assert.equal(again.playCode('e2e4'), false, 'nach dem Ende ist kein Zug mehr möglich')
    const p = createPosition()
    for (const [fen, bare] of [['8/8/4k3/8/8/3K4/8/8 w - - 0 1', true], ['8/8/4k3/8/8/3KN3/8/8 w - - 0 1', true], ['8/8/4k3/8/8/3KP3/8/8 w - - 0 1', false],
        ['8/8/2b1k3/8/8/3KB3/8/8 w - - 0 1', false], ['8/8/3bk3/8/8/3KB3/8/8 w - - 0 1', true], ['8/8/4k3/8/8/3KNN2/8/8 w - - 0 1', false]]) {
        p.load(fen)
        assert.equal(p.bare(), bare, fen)
    }
})

test('Zurücknehmen, Aufgeben, Zugrecht', () => {
    const match = playAll('e2e4 e7e5 g1f3 b8c6')
    assert.ok(match.undo())
    assert.deepEqual(match.moves(), ['e2e4', 'e7e5'])
    assert.equal(match.view().helps, 1)
    assert.ok(match.undo())
    assert.equal(match.undo(), false)
    assert.ok(match.play(12, 28))
    assert.equal(match.play(52, 36), false, 'fremde Figuren lassen sich nicht ziehen')
    assert.equal(match.undo(), false, 'nicht während der Gegner überlegt')
    const black = load('e2e4', 1)
    assert.equal(black.undo(), false, 'der erste Zug des Gegners bleibt')
    assert.ok(black.resign())
    assert.deepEqual([black.view().result, black.view().reason, black.summary()], [-1, 'aufgabe', 'Verloren gegen Rena'])
})

test('Spielstände: hin und zurück, Unbrauchbares wird abgelehnt', () => {
    const match = playAll('e2e4 c7c5 g1f3', { opponent: 'gian', side: 1 })
    const copy = createMatch({ opponent: 'murmel', side: 0 })
    assert.ok(copy.restore(match.serialize()))
    assert.deepEqual(copy.view(), match.view())
    assert.equal(copy.summary(), 'Zug 2, du bist am Zug, gegen Gian')
    assert.equal(playAll('e2e4', { opponent: 'gian', side: 0 }).summary(), 'Zug 1, Gian am Zug')
    const before = JSON.stringify(copy.view())
    for (const bad of ['', '{', 'null', '[]', '{}', '{"opponent":"gian","side":2,"moves":""}', '{"opponent":"wolf","side":0,"moves":""}',
        '{"opponent":"gian","side":0,"moves":"e2e5"}', '{"opponent":"gian","side":0,"moves":7}', '{"opponent":"gian","side":0,"moves":"e2e4 xx"}']) {
        assert.equal(copy.restore(bad), false, bad)
        assert.equal(JSON.stringify(copy.view()), before, 'die laufende Partie bleibt')
    }
})

test('Eröffnungsbuch enthält nur erlaubte Züge', () => {
    const p = createPosition()
    for (const text of LINES) {
        p.load(START)
        for (const code of text.split(' ')) {
            const move = p.find(code)
            assert.notEqual(move, null, text + ': ' + code)
            p.make(move)
        }
    }
    assert.equal(bookMove(['a2a3'], 0.5), '')
})

test('Der Gegner findet Matt und gewinnt Figuren', () => {
    assert.equal(solve({ fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1' }, 5000).move, 'd1d8')
    assert.equal(solve({ fen: 'r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1' }, 200000).move, 'f8c5', 'Matt in drei')
    assert.equal(solve({ fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1' }, 5000).move, 'c3d5')
    assert.equal(solve({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1' }, 5000).move, 'a7a8q')
    assert.ok(solve({ fen: '7k/8/8/8/8/8/8/K7 w - - 0 1' }, 2000).done)
})

test('Unterbrochenes Rechnen führt zum Ziel', () => {
    const thinker = createThinker()
    thinker.begin({ fen: 'r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1', moves: [], seed: 1, skill: { depth: 9, time: 60000, noise: 0 } })
    let slices = 0, answer
    do { answer = thinker.step(2); slices++ } while (!answer.done && slices < 20000)
    assert.ok(answer.done && slices > 5, slices + ' Abschnitte')
    assert.equal(answer.move, 'f8c5')
})

test('Jedes Tier zieht in jeder Lage erlaubt und innerhalb der Zeit', () => {
    const lines = ['', 'e2e4', 'e2e4 e7e5 f1c4 b8c6 d1h5 g7g6', 'f2f3 e7e5 g2g4', 'e2e4 d7d5 e4d5 c7c6 d5c6 e7e5 c6b7 e5e4']
    for (const one of OPPONENTS) for (const moves of lines) {
        const list = moves ? moves.split(' ') : []
        const answer = solve({ moves: list, skill: Object.assign({}, one.skill, { nodes: 3000 }) }, 0)
        assert.ok(playAll(moves || 'e2e4').view(), 'Stellung')
        const match = createMatch({ opponent: one.id, side: 0 })
        for (const code of list) match.playCode(code)
        assert.ok(match.playCode(answer.move), one.name + ' spielt ' + answer.move + ' nach ' + moves)
        assert.ok(one.skill.time <= 7000)
    }
})

test('Jede Stufe ist stärker als die vorherige', () => {
    // Short comparison with reduced thinking time. Detailed results are in docs/SUMMIT-CHESS.md.
    const duel = (a, b, games) => {
        const thinkers = [createThinker(), createThinker()]
        let points = 0
        for (let g = 0; g < games; g++) {
            const match = createMatch({ opponent: a.id, side: 0 })
            match.playCode(['e2e4', 'd2d4', 'g1f3', 'c2c4', 'b1c3', 'e2e3'][g % 6])
            for (let i = 1; i < 160 && !match.view().over; i++) {
                const who = (i + g) % 2, skill = Object.assign({}, (who ? b : a).skill, { nodes: 12000, time: 60000 })
                thinkers[who].begin({ moves: match.moves(), seed: g * 1000 + i, skill })
                let answer
                do { answer = thinkers[who].step(1000) } while (!answer.done)
                assert.ok(match.playCode(answer.move))
            }
            const view = match.view()
            points += view.reason !== 'matt' ? 0.5 : (view.count + g) % 2 ? 1 : 0
        }
        return points / games
    }
    for (const [low, high, games] of [[0, 1, 12], [1, 2, 12], [2, 3, 8]])
        assert.ok(duel(OPPONENTS[high], OPPONENTS[low], games) > 0.5, OPPONENTS[high].name + ' gegen ' + OPPONENTS[low].name)
})

test('Bilder der Spielregeln zeigen genau die erlaubten Züge', () => {
    const name = square => 'abcdefgh'[square & 7] + ((square >> 4) + 1)
    const marked = (cells, mark) => cells.filter(cell => cell.mark === mark).map(cell => name(cell.square)).sort().join(' ')
    const expected = [
        [1, 'c3 c4', 'b3 d3'],
        [2, 'a2 a4 b1 b5 d1 d5 e2 e4', ''],
        [3, 'a1 a5 b2 b4 d2 d4 e1 e5', ''],
        [4, 'a3 b3 c1 c2 c4 c5 d3 e3', ''],
        [5, 'a1 a3 a5 b2 b3 b4 c1 c2 c4 c5 d2 d3 d4 e1 e3 e5', ''],
        [6, 'b2 b3 b4 c2 c4 d2 d3 d4', '']]
    for (const [piece, moves, strikes] of expected) {
        const cells = figure(piece)
        assert.equal(cells.length, 25)
        assert.deepEqual(cells.filter(cell => cell.piece === piece).length, 1, 'eine weisse Figur ' + piece)
        assert.deepEqual([marked(cells, 'zug'), marked(cells, 'schlag')], [moves, strikes], 'Figur ' + piece)
    }
    assert.deepEqual([marked(enPassant(), 'zug'), marked(enPassant(), 'schlag')], ['e6', 'd6'])
    const castle = castling(), row = cells => cells.map(cell => cell.piece).join(' ')
    assert.deepEqual([row(castle.before), row(castle.after)], ['6 0 0 4', '0 4 6 0'])
    // The numbers in the game rules are the ones by which the game ends
    assert.deepEqual([REPEATS, QUIET_PLIES], [3, 100])
})

test('Texte: vollständig und in Schweizer Schreibweise', () => {
    assert.equal(OPPONENTS.length, 6)
    for (const one of OPPONENTS) {
        for (const mood of ['hello', 'think', 'move', 'take', 'hurt', 'check', 'win', 'lose', 'draw'])
            for (let n = 0; n < 12; n++) assert.ok(line(one.id, mood, n).length > 3, one.id + ' ' + mood)
        assert.doesNotMatch(JSON.stringify(one), /ß/)
    }
})
