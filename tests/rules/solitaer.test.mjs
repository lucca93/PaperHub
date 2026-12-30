import test from "node:test"
import assert from "node:assert/strict"
import * as R from "../../modules/ch.paperhub.solitaer/rules/game.mjs"

test("Austeilen, Speichern und erneutes Umdrehen erhalten alle Karten", () => {
    for (let seed = 0; seed < 120; seed++) {
        const start = R.fresh(seed)
        assert.deepEqual(start, R.fresh(seed))
        assert.ok(R.valid(start))
        let s = start
        for (let i = 0; i <= start.stock.length; i++) s = R.apply(s,"draw").state
        assert.deepEqual(s.stock, start.stock)
        assert.deepEqual(s.columns, start.columns)
        const save = {current: R.apply(s,"draw").state, previous: s}
        assert.deepEqual(R.parse(JSON.stringify(save)), save)
    }
})

function position(columns, waste = []) {
    const s = R.fresh(0)
    s.columns = s.columns.map((_, i) => columns[i] || [])
    s.hidden.fill(0)
    s.waste = waste
    s.stock = Array.from({length: R.SIZE}, (_, i) => i).filter(c => !waste.includes(c) && !columns.some(p => p.includes(c)))
    return s
}
test("Passende Teilfolge, Freilegen und König auf leere Spalte", () => {
    const s = position([[9,21,7],[35],[11,25]])
    s.hidden[2] = 1
    const next = R.apply(s,0,1).state
    assert.deepEqual(next.columns[1],[35,21,7])
    assert.deepEqual(s.columns[0],[9,21,7])
    assert.equal(R.apply(s,0,3).error,"king")
    const moved = R.apply(s,2,3).state
    assert.deepEqual(moved.columns[3],[25])
    assert.equal(moved.hidden[2],0)
    assert.ok(R.valid(moved))
})
test("Ablage, Familien und abgelehnte Züge", () => {
    const s = position([[1],[15]], [0])
    const saved = JSON.stringify(s)
    assert.equal(R.apply(s,7,8).error,"family")
    assert.equal(R.apply(s,7,0).error,"alternate")
    assert.equal(R.apply(s,7,2).error,"king")
    assert.equal(JSON.stringify(s), saved)
    const next = R.apply(s,7,7).state
    assert.equal(next.home[0],1)
    assert.ok(R.valid(R.apply(next,0,7).state))
})
test("Alle Karten bis zum Sieg", () => {
    let s = position([])
    s.stock.reverse()
    for (let card = 0; card < R.SIZE; card++) {
        s = R.apply(s,"draw").state
        s = R.apply(s,R.COLUMNS,R.COLUMNS + R.suit(card)).state
        assert.ok(R.valid(s))
    }
    assert.equal(R.score(s), R.SIZE)
    assert.equal(R.apply(s,"draw").error,"emptyStock")
})
test("Beschädigte Daten werden verworfen", () => {
    for (const mutate of [s => s.stock.pop(), s => s.stock[0] = s.stock[1], s => s.moves = -1,
        s => s.home[0] = 14, s => s.hidden[0] = 1, s => s.columns[0] = null]) {
        const current = R.fresh(1)
        mutate(current)
        assert.equal(R.parse(JSON.stringify({current, previous:null})), null)
    }
    assert.equal(R.parse("{"), null)
    assert.equal(R.parse(JSON.stringify({current:R.fresh(1), previous:R.fresh(2)})), null)
})