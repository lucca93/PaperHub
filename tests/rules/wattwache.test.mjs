import test from "node:test"
import assert from "node:assert/strict"
import * as R from "../../modules/ch.paperhub.wattwache/rules/game.mjs"

for (const [level,config] of R.levels.entries()) test(config.name, () => {
    for (let seed = 0; seed < 100; seed++) {
        const initial = R.fresh(level,"WWWWWWWWWWWWWW",seed)
        const first = seed % initial.cells.length
        const flagged = R.apply(initial,first,true)
        assert.ok(R.apply(flagged,first,false).error)
        assert.deepEqual(R.apply(flagged,first,true).cells,initial.cells)
        let s = R.apply(initial,first,false)
        const h = R.shoals(s)
        assert.equal(h.filter(Boolean).length,config.mines)
        assert.equal(R.count(s,h,first),0)
        assert.deepEqual(s,R.apply(initial,first,false))
        assert.ok(R.apply(s,first,false).error)
        if (!s.outcome) {
            const lost = R.apply(s,h.indexOf(true),false)
            assert.equal(lost.outcome,"Mine")
            assert.deepEqual(R.parse(JSON.stringify(lost)),lost)
        }
        for (let i = 0; i < h.length; i++) if (!h[i] && !s.cells[i]) s = R.apply(s,i,false)
        assert.equal(s.outcome,"Sieg")
        assert.deepEqual(R.parse(JSON.stringify(s)),s)
        assert.ok(R.apply(s,first,true).error)
    }
})
test("Beschädigte Stände und Feldgrenzen", () => {
    for (const payload of ["null","{}","?",JSON.stringify(Object.assign(R.fresh(1,"Ada",1),{first:999}))]) assert.equal(R.parse(payload),null)
    assert.deepEqual(R.neighbours(0,7),[7,1])
    assert.ok(R.apply(R.fresh(0,"Ada",1),-1,false).error)
})
