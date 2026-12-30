// WASTELAND, expedition: whole random journeys through all territories, real fights on the way, save check. Run: node --test tests/rules/oedland-tour-reisen.test.mjs
// Played through the real actions (spiel.mjs apply) and only with what the views offer.
import test from "node:test"
import assert from "node:assert/strict"
import * as T from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { apply, check } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { LV_MAX } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { REGIONS } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { offered, decide, endBattle, makeLife, travel } from "../../tools/oedland/tourspieler.mjs"
import { STYLES, freeze, change, views, must, refuse, begin, life, placed, honest } from "../../tools/oedland/tourlabor.mjs"

for (const part of [0, 1]) test("Zufallsreisen durch alle Gebiete: jede angebotene Aktion geht, keine fehlt, überall speicherbar, Teil " + (part + 1), () => {
    const seen = {}, ends = {}
    for (const area of REGIONS) for (let i = 0; i < 2; i++) {
        const seed = part * 100 + i + 1, stage = 1 + (i + part) % 3, how = { short: 86, solve: 45, skip: 12 }
        let state = begin(makeLife(seed * 7919, { level: Math.min(50, area.to + (stage - 1) * 12), style: STYLES[seed % 4], stage }), area.id, { stage }), steps = 0
        const r = { rng: seed * 31 + 5 }
        while (state.trip.phase !== "ende") {
            assert.ok(steps++ < 400, "Sackgasse in " + area.name)
            seen[state.trip.phase + "." + (state.trip.spot ? state.trip.spot.kind : "")] = true
            if (state.battle) state = endBattle(state, r.rng % 100 < how.short ? "sieg" : "flucht")
            else { if ((steps + seed) % 3 === 0) honest(state); views(state) }
            assert.equal(check(freeze(state)), "")
            const saved = JSON.parse(JSON.stringify(state)), action = decide(state, r, how), one = must(state, action), two = must(saved, action)
            assert.equal(JSON.stringify(one.state), JSON.stringify(two.state), "Nach dem Laden anders")
            state = one.state
        }
        honest(state)
        ends[state.trip.outcome] = true
        views(state)
        assert.equal(check(state), "")
        const home = must(state, { type: "tour.heim" }).state
        assert.equal(home.trip, null)
        assert.equal(check(home), "")
    }
    for (const key of ["weg.", "ort.kampf", "ort.fund", "ort.ereignis", "ort.raetsel", "ort.rast", "ort.ziel", "beute.kampf", "beute.fund"]) assert.ok(seen[key], "Nie erreicht: " + key)
    assert.ok(ends.sieg)
})

test("Grauzone bis über die höchste Gegnerstufe hinaus: jeder Zwischenstand lässt sich wieder öffnen", () => {
    let met = 0
    for (const depth of [27, 50]) for (let seed = 1; seed <= 2; seed++) {
        const start = begin(change(makeLife(seed, { level: 40 }), d => { d.world.zone = depth - 1 }), "grauzone", { stage: depth })
        travel(start, { rng: seed * 77 }, { short: 85, bold: true }, (now, action, got) => {
            assert.equal(check(got.state), "", "Tiefe " + depth)
            const trip = got.state.trip, fight = trip && trip.spot ? trip.spot.fight : null
            if (fight) for (const one of fight.enemies) { met++; assert.ok(one.lv <= LV_MAX, "Gegner auf Stufe " + one.lv) }
            // A save from an earlier version with an enemy above the limit stays readable
            if (fight && fight.enemies.length && met % 9 === 0) assert.equal(check(change(got.state, d => { d.trip.spot.fight.enemies[0].lv = LV_MAX + 1 })), "")
        })
    }
    assert.ok(met > 40)
})

test("Ganze Reisen mit echten Kämpfen über tour.zug und tour.gegner", () => {
    let foes = 0
    for (let i = 0; i < 6; i++) {
        const area = REGIONS[(i * 5) % 12], start = begin(makeLife(900 + i, { level: area.to, style: STYLES[i % 4] }), area.id)
        const done = travel(start, { rng: i + 1 }, { bold: true, style: STYLES[i % 4], flee: i === 3 ? 12 : 0 }, (now, action, got) => {
            if (action.type !== "tour.gegner") return
            foes++
            if (foes % 5) return
            assert.equal(T.fitsBattle(now.battle, action.battle), true)
            // The same step a second time no longer belongs to the new state
            refuse(got.state, action)
            assert.equal(check(got.state), "")
        })
        assert.equal(check(done.state), "")
        assert.ok(done.items.some(one => one.kind === "heimkehr"))
    }
    assert.ok(foes > 20)
})

// ---- Save check

test("checkTrip findet Beschädigtes und wirft nie", () => {
    const samples = [begin(life(9), "gleis7")], base = life(9)
    for (const kind of ["kampf", "fund", "ereignis", "raetsel", "rast", "haendler"]) samples.push(placed(base, kind, 15).state)
    samples.push(must(samples[2], { type: "tour.wahl", option: 0 }).state)
    samples.push(must(change(samples[1], d => { d.trip.spot.fight.locked = true }), { type: "tour.kampf" }).state)
    samples.push(must(samples[0], { type: "tour.umkehren" }).state)
    let found = 0, tried = 0
    const junk = [null, undefined, -1, 1.5, "", "x", [], {}, 1e12, NaN]
    for (const state of samples) {
        assert.equal(T.checkTrip(state), "")
        const paths = []
        const collect = (value, path, deep) => { if (deep > 4 || !value || typeof value !== "object") return; for (const key of Object.keys(value)) { paths.push(path.concat(key)); collect(value[key], path.concat(key), deep + 1) } }
        collect(state.trip, ["trip"], 0)
        paths.forEach((path, n) => {
            const bad = copy(state)
            let at = bad
            for (const key of path.slice(0, -1)) at = at[key]
            at[path[path.length - 1]] = junk[n % junk.length]
            const reason = T.checkTrip(bad)
            assert.equal(typeof reason, "string", path.join("."))
            tried++
            if (reason) { found++; return }
            // Whatever gets through must not trip up anywhere
            T.tripView(bad)
            for (const one of offered(bad)) apply(bad, one.action)
        })
    }
    assert.ok(tried > 400 && found / tried > 0.6, found + " von " + tried)
    for (const wrong of [null, 5, "x", {}, { trip: 5 }, { trip: {} }, { trip: { region: "gleis7" } }]) assert.equal(typeof T.checkTrip(wrong), "string")
    assert.notEqual(T.checkTrip(change(samples[8], d => { d.battle = null })), "")
    assert.notEqual(T.checkTrip(change(samples[1], d => { d.trip.items = [copy(d.hero.equip.prim)] })), "")
    assert.equal(T.checkWorld(T.newWorld()), "")
    for (const wrong of [null, {}, { regions: { x: {} }, flags: {}, zone: 0 }, { regions: {}, flags: { a: {} }, zone: 0 }, { regions: {}, flags: {}, zone: -1 }]) assert.notEqual(T.checkWorld(wrong), "")
})
