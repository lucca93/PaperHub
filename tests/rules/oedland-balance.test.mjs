// WASTELAND, balance over whole playthroughs: one short, fixed playthrough per style with the test player from tools/oedland/lebensspieler.mjs.
// Run: node --test tests/rules/oedland-balance.test.mjs
// Checks the save after every action and rough limits at the end. The exact targets (blueprint section 12) are measured by tools/oedland/simulation.mjs over many long playthroughs.
import test from "node:test"
import assert from "node:assert/strict"
import { newLife, playTrip } from "../../tools/oedland/lebensspieler.mjs"
import { check } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { needXp } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { BOSS_UNIQUE } from "../../modules/ch.paperhub.oedland/rules/beute.mjs"
import { XP_PER_FIGHT } from "../../modules/ch.paperhub.oedland/rules/balance/held.mjs"
import { curveAt } from "../../modules/ch.paperhub.oedland/rules/kampfkern.mjs"
import { LEVEL_CAP } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { REGIONS } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { unique } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"

const TRIPS = 10
const between = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${Math.round(v * 1000) / 1000} liegt nicht zwischen ${lo} und ${hi}`)

for (const [style, seed] of [["gewehr", 5], ["nahkampf", 5], ["technik", 5], ["heimlichkeit", 5]]) test(`${style}: ${TRIPS} Expeditionen auf «Normal», jeder Stand gültig, grobe Grenzen eingehalten`, t => {
    const life = newLife(style, "normal", seed), logs = []
    assert.equal(check(life.state), "")
    // check: the player throws as soon as an action is refused or leaves an invalid state
    for (let i = 0; i < TRIPS; i++) logs.push(playTrip(life, { check: true }))
    const fights = [].concat(...logs.map(one => one.fights)), won = fights.filter(one => one.r === "sieg").length, rounds = fights.reduce((n, one) => n + one.n, 0) / fights.length, lost = logs.filter(one => one.outcome === "niederlage").length, home = logs.filter(one => one.outcome === "sieg").length
    t.diagnostic(`Stufe ${life.state.hero.level}, ${won} von ${fights.length} Kämpfen gewonnen, ${rounds.toFixed(1)} Runden, ${lost} gescheitert, ${home} am Ziel, ${life.state.goods.money} Marken, Tag ${life.state.day}`)
    between(life.state.hero.level, 4, 13, "Stufe")
    between(fights.length / TRIPS, 1, 5, "Kämpfe je Expedition")
    between(won / fights.length, 0.7, 1, "gewonnene Kämpfe")
    between(rounds, 2.5, 7, "Runden je Kampf")
    assert.ok(lost <= 4, `${lost} von ${TRIPS} Expeditionen gescheitert`)
    // No dead end: they always get to the goal again, time passes, and there is something to build
    assert.ok(home >= 4, `nur ${home} von ${TRIPS} Expeditionen am Ziel`)
    assert.ok(life.state.day >= TRIPS * 0.7, `nur ${life.state.day} Tage vergangen`)
    assert.ok(logs.reduce((n, one) => n + one.built.length, 0) >= 2, "kaum etwas gebaut")
    between(Math.max(...logs.map(one => one.start.money)), 20, 900, "Marken beim Aufbruch")
})

test("Erfahrung: Stufe 10, 20 und 30 kosten ungefähr so viele Kämpfe, wie die Zielwerte verlangen", () => {
    // An expedition yields, as measured, four to nine fights' worth of experience, less at the start, more later
    const cost = to => { let n = 0; for (let lv = 1; lv < to; lv++) n += needXp(lv) / XP_PER_FIGHT(lv); return n }
    between(cost(10), 35, 85, "bis Stufe 10")
    between(cost(20), 140, 290, "bis Stufe 20")
    between(cost(30), 310, 620, "bis Stufe 30")
})

test("Die Grauzone wird auch über der höchsten Heldenstufe mit jeder Tiefe schwerer", () => {
    // Finds grow with depth. If the enemy curve ends at the maximum level, a finished character gets to depth 24 without defeat
    for (let lv = LEVEL_CAP; lv < LEVEL_CAP + 30; lv += 5) { const a = curveAt(lv), b = curveAt(lv + 5); assert.ok(b.hp > a.hp * 1.05 && b.dmg > a.dmg * 1.08, `Stufe ${lv} bis ${lv + 5}: ${JSON.stringify(a)} ${JSON.stringify(b)}`) }
})

test("Einzelstücke der Endgegner liegen nicht über der Stufe ihres Gebiets", () => {
    for (const area of REGIONS) if (area.boss && BOSS_UNIQUE[area.boss]) { const one = unique(BOSS_UNIQUE[area.boss]); assert.ok(one.from <= area.to && one.from >= area.from, `${one.name}: Stufe ${one.from}, ${area.name} reicht von ${area.from} bis ${area.to}`) }
})
