// WASTELAND, expedition: effects from other areas that only take hold on the road. Run: node --test tests/rules/oedland-tour-wirkung.test.mjs
// Every check measures where the rule is supposed to apply and compares with the same run without the rule.
import test from "node:test"
import assert from "node:assert/strict"
import * as K from "../../modules/ch.paperhub.oedland/rules/tourkern.mjs"
import { apply } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { hpMaxOf } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { makeGear } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { zoneFacts } from "../../modules/ch.paperhub.oedland/rules/wegkarte.mjs"
import { GOAL_AGAIN, PUZZLE } from "../../modules/ch.paperhub.oedland/rules/balance/tour.mjs"
import { LEGEND } from "../../modules/ch.paperhub.oedland/rules/balance/gegenstand.mjs"
import { gear } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { makeLife } from "../../tools/oedland/tourspieler.mjs"

const rngOf = i => (i * 2654435761 + 9) >>> 0
const must = (state, action) => { const r = apply(state, action); assert.ok(r.ok, JSON.stringify(action) + " " + r.error); return r.state }
const life = (seed, level, region) => { const s = copy(makeLife(seed, { level, open: [region], stage: 1 })); delete s.hero.talents.ue_schlaf; return s }
const wear = (state, wish, leg) => { const d = { rng: 77, nextId: state.nextId }, item = makeGear(d, wish); item.leg = leg || null; state.nextId = d.nextId; state.hero.equip[gear(item.base).slot] = item; return state }
const start = (state, region) => copy(must(state, { type: "tour.start", region, stage: 1 }))
// The first site becomes whatever the check needs
const place = (state, kind, i) => { const s = copy(state); s.rng = rngOf(i); s.trip.layers[0][0].kind = kind; return copy(must(s, { type: "tour.weg", to: 0 })) }
const seedFor = rule => { for (let seed = 1; seed < 4000; seed++) { const rules = zoneFacts(seed, 1).rules; if (rules.length === 1 && rules[0] === rule) return seed } throw new Error("Keine Tiefe mit " + rule) }
const zone = rule => { const s = life(9, 38, "grauzone"); s.seed = seedFor(rule); return start(s, "grauzone") }

test("«Wandersegen» heilt auf jeder Etappe den genannten Anteil", () => {
    const gain = leg => { let sum = 0; for (let i = 0; i < 12; i++) { const s = wear(life(1000 + i, 12, "salz"), { base: "t_mantel", lv: 12, rar: 4 }, leg); s.hero.hp = Math.round(hpMaxOf(s) * 0.5); const a = start(s, "salz"), b = must(a, { type: "tour.weg", to: 0 }); sum += (b.hero.hp - a.hero.hp) / hpMaxOf(b) } return sum / 12 }
    assert.ok(Math.abs(gain("wanderer") - gain(null) - LEGEND.wanderer.hp) < 0.005)
})
test("Der Schlüsselbund öffnet jedes Versteck, und die Antwort sagt es vorher", () => {
    const open = keys => { const s = life(5000, 30, "tiefenruh"), at = start(keys ? wear(s, { uq: "u_hausm", lv: 36 }) : s, "tiefenruh"); let n = 0; for (let i = 0; i < 40; i++) { const spot = place(at, "versteck", i); if (keys) assert.equal(K.optionsOf(spot).filter(one => one.text === "Mit dem Schlüsselbund öffnen").length, 1); if (must(spot, { type: "tour.wahl", option: 0 }).trip.phase === "beute") n++ } return n }
    assert.equal(open(true), 40)
    assert.ok(open(false) < 36)
})
test("Unter Abendlicht liegen Gegner und Funde eine Stufe höher", () => {
    const mean = rule => { const at = zone(rule), out = []; for (let i = 0; i < 60; i++) for (const item of must(place(at, "fund", i), { type: "tour.wahl", option: 0 }).trip.spot.loot.items) if (item.k !== "m") out.push(item.lv - at.trip.lv); return out.reduce((a, b) => a + b, 0) / out.length }
    assert.ok(mean("abendlicht") - mean("bleiregen") > 0.6)
})
test("Überzahl und Alte Garde gelten auch in Ereignissen und nach Lärm", () => {
    const plain = zone("bleiregen"), more = zone("ueberzahl"), guard = zone("elitewache")
    for (let i = 0; i < 60; i++) {
        const foes = (at, n) => { const d = copy(at); d.rng = rngOf(i); return K.eventFoes(d, K.lawsOf(d), { n }) }
        assert.equal(foes(plain, 2).length, 2)
        assert.equal(foes(more, 2).length, 3)
        assert.equal(foes(more, 1).length, 2)
        assert.ok(foes(guard, 2)[0].elite && !foes(guard, 2)[1].elite && !foes(plain, 2)[0].elite)
    }
})
test("«Leichter Schlaf»: Niemand überrascht dich, und keine Antwort behauptet es", () => {
    const run = know => { const s = life(4, 12, "kraehenwald"); if (know) s.hero.talents.ue_schlaf = 1; const at = start(s, "kraehenwald"); let n = 0; for (let i = 0; i < 80; i++) { const spot = place(at, "kampf", i); if (spot.trip.spot.fight.ambush === "gegner") n++; if (know) for (const one of K.optionsOf(spot)) assert.ok(!/überraschen dich/.test(one.outcome || ""), one.outcome) } return n }
    assert.equal(run(true), 0)
    assert.ok(run(false) > 4)
})
test("«Beim nächsten Kampf fehlt ein Gegner» wird nie an einem Einzelnen verbraucht", () => {
    const at = start(life(77, 19, "dornwall"), "dornwall")
    let alone = 0
    for (let i = 0; i < 300; i++) {
        const group = calm => { const s = copy(at); s.rng = rngOf(i); s.trip.calm = calm; return { n: K.groupFor(s, K.lawsOf(s), 0).length, left: s.trip.calm } }, a = group(0), b = group(1)
        if (a.n === 1) alone++
        assert.deepEqual(b, a.n === 1 ? { n: 1, left: 1 } : { n: a.n - 1, left: 0 })
    }
    assert.ok(alone > 5)
})
test("Folgen einer Antwort bleiben ein Satz, auch mit Ruf", () => {
    const says = (good, bad) => K.outcomeText({ test: {}, good, bad })
    assert.equal(says({ rep: { ziegel: 10 }, xp: 5 }, { rep: { wacht: -10 } }), "Gelingt es: Ruf beim Ziegelbund und Erfahrung. Sonst: Ärger mit der Grauen Wacht.")
    assert.equal(says({ rep: { gilde: 10 } }, { rep: { lampe: -10 } }), "Gelingt es: Ruf bei der Kettengilde. Sonst: Ärger mit dem Lampenorden.")
})
test("Aufbrechen am Ziel eines Auftrags nennt den höheren Schaden", () => {
    const at = place(start(life(8, 12, "rosthain"), "rosthain"), "raetsel", 1), goal = copy(at)
    goal.trip.spot.prize = "auftrag"
    const says = (state, part) => assert.ok(K.optionsOf(state).some(one => one.outcome && one.outcome.includes(String(Math.round(part * 100)))), JSON.stringify(K.optionsOf(state).map(one => one.outcome)))
    says(at, PUZZLE.force.hurt)
    says(goal, PUZZLE.force.hurt + GOAL_AGAIN)
})
