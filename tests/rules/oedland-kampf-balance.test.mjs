// WASTELAND, combat: targets with the simple test player from tools/oedland/spieler.mjs (blueprint section 12).
// Run: node --test tests/rules/oedland-kampf-balance.test.mjs
// Small sample with wide limits: it catches rough shifts, exact values need far more fights.
// Ordinary fights start with 55 to 100 % of hit points, as on the road during an expedition. Bosses are met rested.
import test from "node:test"
import assert from "node:assert/strict"
import { FIGHT_STEPS, STYLES, choose, fight, makeFighter, makeWish } from "../../tools/oedland/spieler.mjs"
import { act, enemyGroup, startBattle } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { FOES } from "../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import { curveAt } from "../../modules/ch.paperhub.oedland/rules/kampfkern.mjs"
import { freeze } from "../../tools/oedland/kampflabor.mjs"

const STYLE = Object.keys(STYLES), between = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v.toFixed(3)} liegt nicht zwischen ${lo} und ${hi}`)
const mean = (list, value) => list.reduce((n, one) => n + value(one), 0) / list.length
const START = [0.92, 0.76, 0.6]
function series(kind, levels, n, options) {
    const o = options || {}, out = []
    for (let i = 0; i < n; i++) for (const level of levels) for (const style of o.styles || STYLE) {
        const d = { rng: (i * 7919 + level * 104729 + 17 + (o.from || 0)) >>> 0, nextId: 1 }
        makeFighter(d, style, level, { difficulty: o.difficulty || "normal", share: o.share || (kind === "boss" ? 1 : START[i % 3]) })
        const e = fight(d, makeWish(d, level, kind), style)
        assert.ok(e.steps < FIGHT_STEPS)
        out.push({ style, level, won: e.result === "sieg", rounds: e.rounds, share: e.share })
    }
    return out
}
const wins = list => mean(list, one => one.won ? 1 : 0)

test("Gewöhnliche Kämpfe: 3 bis 7 Runden, meist gewonnen, vier Stile auf einer Höhe", t => {
    const all = series("normal", [1, 5, 10, 20, 30, 40], 3), by = STYLE.map(style => all.filter(one => one.style === style))
    t.diagnostic(STYLE.map((style, i) => `${style} ${Math.round(100 * wins(by[i]))} % in ${mean(by[i], one => one.rounds).toFixed(1)} Runden, Rest ${Math.round(100 * mean(by[i], one => one.share))} %`).join(" · "))
    between(wins(all), 0.91, 1, "Siege")
    for (let i = 0; i < 4; i++) { between(mean(by[i], one => one.rounds), 3, 7, STYLE[i] + ", Runden"); between(wins(by[i]), 0.83, 1, STYLE[i] + ", Siege"); between(mean(by[i], one => one.share), 0.4, 0.85, STYLE[i] + ", Rest") }
    assert.ok(Math.max(...by.map(wins)) - Math.min(...by.map(wins)) <= 0.2)
    // A walk in the park at no level and a slaughterhouse at none
    for (const level of [1, 5, 10, 20, 30, 40]) { const some = all.filter(one => one.level === level); between(wins(some), 0.75, 1, "Siege auf Stufe " + level); between(mean(some, one => one.share), 0.35, 0.85, "Rest auf Stufe " + level) }
})
test("Bosse sind deutlich schwerer als gewöhnliche Kämpfe", t => {
    const all = series("boss", [4, 12, 24, 38], 3), rested = series("normal", [4, 12, 24, 38], 2, { share: 1 })
    t.diagnostic(`Bosse ${Math.round(100 * wins(all))} % in ${mean(all, one => one.rounds).toFixed(1)} Runden, Rest ${Math.round(100 * mean(all, one => one.share))} % · gewöhnlich, ebenfalls ausgeruht: Rest ${Math.round(100 * mean(rested, one => one.share))} %`)
    between(wins(all), 0.65, 0.98, "Siege")
    assert.ok(mean(all, one => one.rounds) > mean(rested, one => one.rounds) + 1)
    assert.ok(mean(all, one => one.share) < mean(rested, one => one.share) - 0.1)
})
test("Leicht, Normal und Schwer unterscheiden sich spürbar", () => {
    const rest = difficulty => mean(series("normal", [8, 26], 9, { difficulty, share: 1, styles: ["gewehr", "nahkampf"] }), one => one.share), easy = rest("leicht"), normal = rest("normal"), hard = rest("schwer")
    assert.ok(easy > normal + 0.03 && normal > hard + 0.03, `${easy} ${normal} ${hard}`)
})
test("Die Kurve der Gegner steigt stetig", () => {
    for (let lv = 1; lv < 60; lv++) { const a = curveAt(lv), b = curveAt(lv + 1); assert.ok(b.hp >= a.hp && b.dmg >= a.dmg && b.dmg / a.dmg < 1.3, "Stufe " + lv) }
})
test("Der Testspieler entscheidet wiederholbar, ohne etwas zu verändern, und kommt gegen jeden Gegner zurecht", () => {
    for (let i = 0; i < FOES.length; i++) {
        const style = STYLE[i % 4], d = { rng: 900 + i * 37, nextId: 1 }
        makeFighter(d, style, 15)
        assert.equal(startBattle(d, { enemies: [{ id: FOES[i].id, lv: 15 }], region: "rosthain", ground: "wald" }, []), undefined)
        const b = freeze(JSON.parse(JSON.stringify(d.battle))), deed = choose(b, style)
        assert.deepEqual(choose(b, style), deed)
        assert.equal(act(b, deed).ok, true)
        assert.equal(act(b, choose(b)).ok, true)
    }
    assert.ok(enemyGroup({ rng: 3 }, { pool: [["aschhund", 1]], lv: 3, size: "normal" }).length > 1)
})
