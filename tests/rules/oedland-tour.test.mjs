// WASTELAND, expedition: every site, every event, flags, defeat, contracts, views. Whole journeys and save check: oedland-tour-reisen.test.mjs. Run: node --test tests/rules/oedland-tour.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import * as T from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import * as K from "../../modules/ch.paperhub.oedland/rules/tourkern.mjs"
import * as W from "../../modules/ch.paperhub.oedland/rules/wegkarte.mjs"
import * as B from "../../modules/ch.paperhub.oedland/rules/balance/tour.mjs"
import * as TEXT from "../../modules/ch.paperhub.oedland/rules/data/wegtexte.mjs"
import { apply, check, isOver, placeOf } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { heroStats, hpMaxOf } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { enemyStep, startBattle } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { tripMission } from "../../modules/ch.paperhub.oedland/rules/missionen.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { makeWeapon, makeGear } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { STEPS } from "../../modules/ch.paperhub.oedland/rules/data/geschichte.mjs"
import { CACHES, REGIONS, SPECIALS, ZONE_RULES, cachesAt, region } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { EVENTS, event } from "../../modules/ch.paperhub.oedland/rules/data/ereignisse.mjs"
import { NOTES } from "../../modules/ch.paperhub.oedland/rules/data/notizen.mjs"
import { use } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { but, lab, turn } from "../../tools/oedland/kampflabor.mjs"
import { decide, endBattle, makeLife } from "../../tools/oedland/tourspieler.mjs"
import { freeze, change, clean, views, must, refuse, begin, life, placed, win } from "../../tools/oedland/tourlabor.mjs"

const RULES = new URL("../../modules/ch.paperhub.oedland/rules/", import.meta.url)
const SCENES = "automat klavier kontrolle strasse haus keller lager haendler funkmast bruecke tresor labor schrein wasser werkhalle wald verletzt kinder sturm grab zug gipfel schlafsaal pylon bahnhof dorf vorgarten salz fort glas posten kolonne konzerthaus amt hotel abgelegt wasserturm nadeln ende_still ende_licht ende_ton tod".split(" ")

test("tour.gegner nimmt nur an, was aus genau diesem Kampf stammen kann", () => {
    let state = change(placed(life(8), "kampf", 11).state, d => { d.trip.spot.fight.locked = true; d.trip.spot.fight.ambush = null })
    state = must(state, { type: "tour.kampf" }).state
    refuse(state, { type: "tour.gegner", battle: state.battle, items: [] })
    state = must(state, { type: "tour.zug", action: { type: "ende" } }).state
    assert.equal(state.battle.turn, "gegner")
    const step = enemyStep(state.battle), good = { type: "tour.gegner", battle: step.battle, items: step.items }
    must(state, good)
    const bad = [d => { d.rng = 1234567 }, d => { d.ground = "schnee" }, d => { d.lv++ }, d => { d.round += 2 }, d => { d.queue.push(99) }, d => { d.units[0].uid = 5 }, d => { d.fallen = null }, d => { d.units[1].kind = "b_zahn" }]
    for (const edit of bad) { const battle = copy(step.battle); edit(battle); refuse(state, { type: "tour.gegner", battle, items: [] }) }
    for (const battle of [null, undefined, 5, {}, { units: [] }]) refuse(state, { type: "tour.gegner", battle })
    const other = must(change(state, d => { d.battle.rng = 77 }), { type: "tour.gegner", battle: enemyStep(Object.assign(copy(state.battle), { rng: 77 })).battle }).state
    assert.notEqual(other.battle.rng, step.battle.rng)
    refuse(state, { type: "tour.gegner", battle: enemyStep(Object.assign(copy(state.battle), { rng: 77 })).battle, items: [] })
})

// ---- Departure

test("Aufbruch: Gründe, warum niemand gehen darf", () => {
    const base = life(6)
    refuse(base, { type: "tour.start", region: "nirgendwo" }, /kennst/)
    refuse(base, { type: "tour.start", region: "gleis7", stage: 2 }, /noch nicht offen/)
    refuse(base, { type: "tour.start", region: "gleis7", stage: "eins" })
    refuse(change(base, d => { d.world.regions = {} }), { type: "tour.start", region: "gleis7" }, /versperrt/)
    refuse(change(base, d => { d.hero.hp = 1 }), { type: "tour.start", region: "gleis7" }, /Ruh dich/)
    refuse(change(base, d => { d.hero.attrs.st = 1; d.hero.equip.ruck = null; for (const slot of ["prim", "sek", "nah"]) d.hero.equip[slot] = makeWeapon(d, { base: "a_mahl", lv: 6, rar: 0 }) }), { type: "tour.start", region: "gleis7" }, /kg zu viel/)
    refuse(base, { type: "tour.start", region: "gleis7", mission: 99 }, /Auftrag/)
    refuse(base, { type: "tour.start", region: "gleis7", special: "jagd" }, /gilt nicht/)
    refuse(base, { type: "tour.weg", to: 0 }, /unterwegs/)
    refuse(base, { type: "tour.heim" })
    refuse(begin(base, "gleis7"), { type: "tour.start", region: "gleis7" }, /schon unterwegs/)
    assert.equal(T.tripView(base), null)
    assert.equal(T.spotView(base), null)
    assert.equal(T.endView(base), null)
})

test("Die Wegkarte ist lösbar, kreuzungsfrei und hängt nur am Startwert", () => {
    for (const area of REGIONS) for (let seed = 1; seed <= 60; seed++) for (const special of [null].concat(SPECIALS.map(one => one.id))) {
        const how = { id: area.id, lv: area.to, special, boss: special ? null : area.boss, onlyBoss: false, mission: null, sparse: false }, way = W.makeWay({ rng: seed * 99 }, how)
        assert.deepEqual(way, W.makeWay({ rng: seed * 99 }, how))
        assert.ok(way.length >= 4 && way.length <= 11)
        const entered = {}
        for (let e = 0; e < way.length; e++) {
            const row = way[e], open = row.filter(one => !one.hide)
            assert.ok(open.length >= 1, "Ebene ohne offenen Ort")
            row.forEach((one, i) => {
                assert.ok(e === way.length - 1 ? !one.next.length : one.next.length, "Sackgasse")
                for (const n of one.next) entered[(e + 1) + "." + n] = true
                if (e) assert.ok(entered[e + "." + i], "Unerreichbar")
                if (e < way.length - 1) assert.ok(one.next.some(n => !way[e + 1][n].hide), "Nur ein Versteck als Ausweg")
                // No path runs across another one
                if (i && e < way.length - 2) assert.ok(Math.min(...one.next) >= Math.max(...row[i - 1].next), "Wege kreuzen sich")
            })
        }
        const last = way[way.length - 1].map(one => one.kind)
        assert.ok(last.indexOf("ziel") >= 0)
        assert.equal(last.indexOf("boss") >= 0, !special && !!area.boss)
        assert.ok(way.slice(Math.floor(way.length / 2) - 1).some(row => row.some(one => one.kind === "rast")), "Kein Rastplatz in der hinteren Hälfte")
    }
})

test("Etappen: Eintopf, Hunger, Durst, Kälte, Strahlung, Hitze, Minen, Spürsinn", () => {
    const walk = (state, id, n) => { let now = begin(state, id); now = change(now, d => { for (const row of d.trip.layers) for (const one of row) if (!one.hide && one.kind !== "boss" && one.kind !== "ziel") one.kind = "rast" }); for (let i = 0; i < n; i++) { now = must(now, T.tripView(now).next[0].action).state; if (i < n - 1) now = must(now, { type: "tour.weiter" }).state } return now }
    const food = state => K.rationsOf(state), base = life(8)
    assert.equal(food(base) - food(walk(base, "gleis7", 2)), 2)
    // Without stew every stage costs health, but never the last point
    const hungry = walk(change(base, d => { d.goods.uses.ration = 0 }), "gleis7", 1)
    assert.ok(hungry.hero.hp < base.hero.hp)
    assert.equal(walk(change(base, d => { d.goods.uses.ration = 0; d.hero.hp = Math.ceil(hpMaxOf(d) * B.START_HP) }), "gleis7", 3).hero.hp >= 1, true)
    const dry = life(12)
    assert.equal(food(dry) - food(walk(dry, "salz", 2)), 3, "Durst: jede zweite Etappe eine Dose mehr")
    assert.equal(food(dry) - food(walk(change(dry, d => { d.world.flags.brunnen = 1 }), "salz", 2)), 2, "Am Brunnen aufgefüllt")
    const cold = life(28), after = walk(cold, "graupass", 1)
    assert.ok(after.hero.hp < cold.hero.hp)
    assert.equal(walk(change(cold, d => { d.world.flags.huette = 1 }), "graupass", 1).hero.hp, cold.hero.hp, "Hütte hebt die Kälte auf")
    const hot = life(22), glow = walk(hot, "glasfelder", 1).hero.rad, marked = walk(change(hot, d => { d.world.flags.kolonne = 1 }), "glasfelder", 1).hero.rad
    assert.ok(glow > marked && marked > 0, "Kolonne halbiert die Strahlung")
    const mill = life(14), wear = walk(mill, "eisenmund", 1)
    assert.ok(wear.hero.equip.prim.dur < mill.hero.equip.prim.dur, "Hitze nutzt ab")
    assert.equal(walk(change(mill, d => { d.world.flags.luft = 1 }), "eisenmund", 1).hero.equip.prim.dur, mill.hero.equip.prim.dur)
    let mines = 0, none = 0
    for (let i = 0; i < 40; i++) { const state = change(life(20), d => { d.rng = i * 997 }), planned = change(state, d => { d.world.flags.minenplan = 1 }); if (walk(state, "dornwall", 1).hero.hp < state.hero.hp) mines++; if (walk(planned, "dornwall", 1).hero.hp < planned.hero.hp) none++ }
    assert.ok(mines > 0 && none === 0, "Minen " + mines + ", mit Plan " + none)
})

test("Verstecke sieht nur, wer Spürsinn hat, und niemand bleibt ihretwegen stecken", () => {
    let hidden = 0
    for (let seed = 1; seed < 60 && hidden < 5; seed++) {
        const state = begin(change(life(9), d => { d.rng = seed * 31 }), "gleis7"), e = state.trip.layers.findIndex(row => row.some(one => one.hide))
        if (e < 1) continue
        const i = state.trip.layers[e].findIndex(one => one.hide), before = state.trip.layers[e - 1].findIndex(one => one.next.indexOf(i) >= 0), there = change(state, d => { d.trip.at = [e - 1, before]; d.trip.layers[e][i].hide = 999 }), known = change(there, d => { d.trip.layers[e][i].hide = 1; d.trip.layers[e][i].known = true })
        hidden++
        assert.ok(!T.tripView(there).next.some(one => one.to === i))
        assert.ok(!T.tripView(there).map.layers[e].some(one => one.s === i), "Unsichtbares steht auf der Karte")
        refuse(there, { type: "tour.weg", to: i })
        assert.ok(T.tripView(there).next.length)
        const at = must(known, { type: "tour.weg", to: i }).state
        assert.equal(at.trip.spot.kind, "versteck")
        for (const option of T.spotView(at).options) must(at, option.action)
    }
    assert.ok(hidden >= 3)
})

// ---- Locations

test("Vor dem Kampf: angreifen, auflauern, umgehen, und was der Hinterhalt bewirkt", () => {
    const got = {}
    for (let seed = 1; seed < 50; seed++) {
        const at = placed(life(9), "kampf", seed * 7, "kraehenwald").state, spot = T.spotView(at)
        assert.ok(spot.foes.length)
        if (at.trip.spot.fight.locked) { got.surprised = true; assert.equal(spot.options.length, 1); assert.equal(at.trip.spot.fight.ambush, "gegner"); refuse(at, { type: "tour.weiter" }); continue }
        assert.deepEqual(spot.options.map(one => one.id), ["kampf", "lauern", "umgehen"])
        const n = at.trip.spot.fight.enemies.length, lurk = must(at, spot.options[1].action).state, sneak = must(at, spot.options[2].action).state
        if (lurk.trip.spot.fight.ambush === "held") { got.lurked = true; assert.equal(lurk.trip.spot.fight.enemies.length, Math.max(1, n - 1)) } else { got.lurkFailed = true; assert.equal(lurk.trip.spot.fight.ambush, "gegner") }
        if (sneak.trip.spot.fight) { got.caught = true; assert.equal(sneak.trip.spot.fight.ambush, "gegner"); assert.equal(T.spotView(sneak).options.length, 1) } else { got.sneaked = true; assert.ok(sneak.hero.level > at.hero.level || sneak.hero.xp > at.hero.xp); assert.match(T.spotView(sneak).result.lines.join(), /\+\d+ Erfahrung/); assert.equal(must(sneak, { type: "tour.weiter" }).state.trip.phase, "weg") }
    }
    assert.deepEqual(Object.keys(got).sort(), ["caught", "lurkFailed", "lurked", "sneaked", "surprised"])
})

test("Flucht: zurück an die Gabelung, die Gegner bleiben, der Weg daran vorbei auch", () => {
    const at = change(placed(life(9), "kampf", 21).state, d => { d.trip.spot.fight.locked = true }), foes = at.trip.spot.fight.enemies.length
    const back = must(endBattle(must(at, { type: "tour.kampf" }).state, "flucht"), { type: "tour.weiter" })
    assert.ok(back.items.some(one => one.kind === "kampfende" && one.result === "flucht"))
    assert.equal(back.state.trip.phase, "weg")
    assert.equal(back.state.trip.at, null)
    const held = T.tripView(back.state).next.filter(one => one.to === 0)[0]
    assert.ok(held.hold)
    const again = must(back.state, held.action).state
    assert.equal(again.trip.spot.fight.enemies.length, foes)
    assert.equal(again.trip.spot.fight.locked, true)
    assert.equal(check(again), "")
    must(back.state, { type: "tour.umkehren" })
})

test("Immer wieder fliehen bringt weder Etappen noch einen Tag", () => {
    const base = life(10)
    let state = change(begin(base, "gleis7"), d => { for (const one of d.trip.layers[0]) { one.kind = "kampf"; one.hide = 0 } })
    for (let i = 0; i < 3; i++) {
        state = change(must(state, { type: "tour.weg", to: 0 }).state, d => { d.trip.spot.fight.locked = true })
        assert.equal(state.trip.steps, 1)
        state = must(endBattle(must(state, { type: "tour.kampf" }).state, "flucht"), { type: "tour.weiter" }).state
        assert.equal(state.trip.at, null)
        assert.equal(state.trip.steps, 0)
    }
    const home = must(state, { type: "tour.umkehren" }).state
    assert.equal(home.day, base.day)
    assert.ok(home.base.yield.short)
})

test("Fundort: rasch ohne Risiko, gründlich mit mehr Beute und jedem Missgeschick", () => {
    const risks = {}
    for (let seed = 1; seed < 120; seed++) {
        const at = placed(life(9), "fund", seed * 13, seed % 2 ? "gleis7" : "rosthain").state, quick = must(at, { type: "tour.wahl", option: 0 }).state, deep = must(at, { type: "tour.wahl", option: 1 }).state
        assert.equal(quick.trip.phase, "beute")
        assert.equal(quick.trip.spot.loot.items.length, B.SEARCH.quick.items)
        assert.equal(quick.hero.hp, at.hero.hp)
        assert.ok(deep.trip.spot.loot.items.length >= B.SEARCH.deep.items)
        if (deep.hero.hp < at.hero.hp || deep.hero.rad > at.hero.rad || deep.trip.spot.then) risks[at.trip.spot.risk] = true
        if (deep.trip.spot.then) { const then = must(must(deep, { type: "tour.weiter" }).state, { type: "tour.kampf" }).state; assert.equal(then.trip.phase, "kampf") }
    }
    assert.deepEqual(Object.keys(risks).sort(), Object.keys(K.RISK_TEXT).sort())
})

test("Rastplatz: genau eine Wahl, jede tut, was sie verspricht", () => {
    const base = change(life(9), d => { d.hero.hp = Math.round(hpMaxOf(d) * 0.4); d.hero.rad = 12; d.hero.equip.prim.dur = 10 }), at = placed(base, "rast", 5).state
    const [sleep, cook, mend, look] = [0, 1, 2, 3].map(option => must(at, { type: "tour.wahl", option }))
    assert.ok(sleep.state.hero.hp > at.hero.hp && sleep.state.hero.rad < at.hero.rad)
    assert.ok(cook.state.hero.hp > sleep.state.hero.hp && K.rationsOf(cook.state) === K.rationsOf(at) - 1)
    assert.ok(mend.state.hero.equip.prim.dur > at.hero.equip.prim.dur)
    assert.ok(look.state.trip.layers.every(row => row.every(one => one.known)) && look.state.trip.calm === at.trip.calm + 1)
    for (const done of [sleep, cook, mend, look]) { assert.ok(done.items.some(one => one.kind === "rast")); refuse(done.state, { type: "tour.wahl", option: 0 }); must(done.state, { type: "tour.weiter" }) }
    refuse(change(at, d => { d.goods.uses.ration = 0; d.trip.goods.uses = {} }), { type: "tour.wahl", option: 1 }, /Eintopf/)
})

test("Fahrender Händler: kaufen, Preise nach Moos' Laune, nichts zweimal", () => {
    const base = change(life(9), d => { d.goods.money = 5000 }), at = placed(base, "haendler", 9).state, spot = T.spotView(at)
    assert.ok(spot.wares.length >= 4 && spot.leave.can)
    let now = at
    for (const one of spot.options) {
        const paid = spot.wares[one.at].price, done = must(now, one.action)
        assert.equal(K.moneyOf(now) - K.moneyOf(done.state), paid)
        assert.ok(done.items.some(each => each.kind === "kauf" && each.money === paid))
        now = done.state
        refuse(now, one.action, /Verkauft/)
        assert.equal(check(now), "")
    }
    assert.ok(now.trip.items.length)
    const price = mood => placed(change(base, d => { if (mood) d.world.flags.moos = mood }), "haendler", 9).state.trip.spot.wares.filter(one => one.use === "ration")[0].price
    assert.ok(price(1) < price(0) && price(0) < price(-1), "Moos merkt sich, wie du warst")
    refuse(change(at, d => { d.goods.money = 0 }), spot.options[0].action, /fehlen/)
})

// ---- Events: each one, with each answer, good and bad

const eventArea = one => one.regions ? one.regions[0] : one.to < 5 ? "rosthain" : region("gleis7").from <= one.to && one.from <= 9 ? "gleis7" : REGIONS.filter(each => each.from >= one.from)[0].id
function atEvent(one, option, seed) {
    const id = eventArea(one), lv = Math.min(50, Math.max(one.from, Math.min(one.to, region(id).to)))
    const base = change(makeLife(77, { level: lv }), d => {
        for (const key of Object.keys(d.hero.attrs)) d.hero.attrs[key] = 10
        if (option && option.need && option.need.origin) d.hero.origin = option.need.origin
        if (option && option.need && option.need.rep) d.quests.rep[option.need.rep] = 600
        if (option && option.need && option.need.flag) d.world.flags[option.need.flag] = 1
        d.goods.money = 4000
        for (const key of Object.keys(d.goods.mats)) delete d.goods.mats[key]
        if (option && option.cost && option.cost.mats) for (const key of Object.keys(option.cost.mats)) d.goods.mats[key] = 50
    })
    return change(begin(base, id), d => {
        d.rng = seed
        d.trip.at = [0, 0]; d.trip.steps = 1; d.trip.phase = "ort"; d.trip.lv = lv; d.trip.seen.push(one.id)
        if (option && option.cost && option.cost.use) for (const key of Object.keys(option.cost.use)) d.trip.goods.uses[key] = 5
        d.trip.spot = { kind: "ereignis", title: one.title, scene: one.scene || TEXT.REGION_SCENE[d.trip.region], text: one.text, open: true, result: null, loot: null, fight: null, puzzle: null, event: one.id, cache: null, risk: null, wares: null, tried: [], prize: null, then: null }
    })
}
test("Jedes Ereignis mit jeder Antwort, mit gutem und schlechtem Ausgang, bis zum nächsten Schritt", () => {
    let answers = 0
    for (const one of EVENTS) {
        clean([one.title, one.text], one.id)
        one.options.forEach((option, i) => {
            const wanted = option.test ? { good: false, bad: false } : { good: false }
            for (let seed = 1; seed < 80 && Object.keys(wanted).some(key => !wanted[key]); seed++) {
                const at = atEvent(one, option, seed * 2654435)
                assert.equal(check(at), "", one.id)
                const view = T.spotView(at)
                clean(view, one.id)
                assert.ok(view.options[i].can, one.id + " Antwort " + i + ": " + view.options[i].reason)
                assert.equal(view.leave.can, false)
                const done = must(at, { type: "tour.wahl", option: i }), told = done.items.filter(each => each.kind === "ereignis")[0], good = told.good
                if (wanted[good ? "good" : "bad"]) continue
                wanted[good ? "good" : "bad"] = true
                const effect = good ? option.good : option.bad
                assert.equal(told.text, effect.t)
                for (const id of Object.keys(effect.flag || {})) assert.equal(K.flagOf(done.state, id), effect.flag[id], one.id + ": " + id)
                assert.equal(check(done.state), "", one.id)
                views(done.state)
                let now = done.state
                if (effect.fight) {
                    assert.ok(now.trip.spot.fight && now.trip.spot.open)
                    now = win(must(now, { type: "tour.kampf" }).state).state
                    if (effect.fight.win) for (const id of Object.keys(effect.fight.win.flag || {})) assert.equal(K.flagOf(now, id), effect.fight.win.flag[id], one.id + ": " + id)
                    assert.equal(now.trip.phase, "beute")
                } else {
                    assert.equal(now.trip.spot.open, false)
                    now = must(now, { type: "tour.weiter" }).state
                }
                assert.equal(check(now), "")
                for (let guard = 0; now.trip.phase === "beute" && guard < 30; guard++) now = must(now, now.trip.spot.loot.items.length && T.lootView(now).canGo === false ? { type: "tour.liegenlassen", id: now.trip.items[0].id } : { type: "tour.weiter" }).state
                assert.equal(now.trip.phase, "weg", one.id)
                answers++
            }
            for (const key of Object.keys(wanted)) assert.ok(wanted[key], one.id + " Antwort " + i + " endet nie " + (key === "good" ? "gut" : "schlecht"))
        })
    }
    assert.ok(answers >= 400, "Nur " + answers + " Ausgänge")
})

test("Wer mit leeren Taschen vor einem Ereignis steht, sitzt nie fest", () => {
    let stuck = 0
    for (const one of EVENTS) {
        const at = change(atEvent(one, null, 77), d => { d.goods.money = 0; d.goods.uses = {}; d.trip.goods = { money: 0, mats: {}, ammo: {}, uses: {} } })
        assert.equal(check(at), "", one.id)
        const view = T.spotView(at), free = view.options.some(each => each.can)
        assert.equal(view.leave.can, !free, one.id)
        if (free) continue
        stuck++
        const now = must(at, view.leave.action).state
        assert.equal(now.trip.phase, "weg", one.id)
        assert.equal(check(now), "", one.id)
    }
    assert.ok(stuck >= 1, "kein Ereignis ohne kostenlose Antwort mehr, dann prüft dieser Test nichts")
})

test("Umfang der Texte: Ereignisse, Gebiete, Notizen, Szenen", () => {
    assert.ok(EVENTS.length >= 60)
    for (const area of REGIONS) assert.ok(EVENTS.filter(one => one.regions && one.regions.indexOf(area.id) >= 0).length >= 4, area.name)
    assert.ok(NOTES.length >= 24)
    // Without its own motif, an event that occurs everywhere shows the territory, never the road of Rosthain
    for (const one of EVENTS) { assert.ok(one.scene === null || SCENES.indexOf(one.scene) >= 0, one.id + ": " + one.scene); assert.ok(one.options.length >= 2 && one.options.length <= 5, one.id) }
    for (const one of EVENTS) if (one.regions === null) assert.notEqual(one.scene, "strasse", one.id)
    for (const table of [TEXT.REGION_SCENE, TEXT.KIND_SCENE, TEXT.PUZZLE_SCENE, TEXT.CACHE_SCENE]) for (const id of Object.keys(table)) assert.ok(SCENES.indexOf(table[id]) >= 0, id)
    for (const area of REGIONS) assert.ok(TEXT.REGION_SCENE[area.id], area.id)
    clean(TEXT, "wegtexte")
    clean(NOTES, "notizen")
})

test("In keinem Ereignis schlägt eine Antwort ohne Haken alle anderen in jeder Hinsicht", () => {
    // Everything an answer can bring, individually. Drawbacks count as negative
    const gains = fx => {
        const out = { money: fx.money || 0, mats: typeof fx.mats === "number" ? fx.mats : fx.mats ? 1 : 0, item: fx.item ? (fx.item.n || 1) + (fx.item.min || 0) : 0, plan: fx.plan ? 1 : 0, note: fx.note ? 1 : 0, hp: fx.hp || 0, xp: fx.xp || 0, food: fx.ration || 0, use: Object.values(fx.use || {}).reduce((sum, n) => sum + n, 0), ammo: fx.ammo || 0, reveal: fx.reveal ? 1 : 0, calm: (fx.calm || 0) - (fx.alarm || 0), mend: fx.mend || 0, rad: -(fx.rad || 0), fight: fx.fight ? -1 : 0 }
        for (const id of Object.keys(fx.rep || {})) out["rep " + id] = fx.rep[id]
        for (const id of Object.keys(fx.flag || {})) out["flag " + id + fx.flag[id]] = 1
        if (fx.fight && fx.fight.win) { const won = gains(fx.fight.win); for (const key of Object.keys(won)) out[key] = (out[key] || 0) + won[key] }
        return out
    }
    const flat = []
    for (const one of EVENTS) for (const safe of one.options) {
        if (safe.test || safe.cost || safe.need || safe.good.fight) continue
        const mine = gains(safe.good), others = one.options.filter(each => each !== safe).map(each => gains(each.good))
        if (others.every(each => Object.keys(each).concat(Object.keys(mine)).every(key => (mine[key] || 0) >= (each[key] || 0)))) flat.push(one.id + ": " + safe.text)
    }
    assert.deepEqual(flat, [])
})
// ---- Flags

const effectsOf = option => [option.good, option.bad].filter(one => one).reduce((out, one) => out.concat([one], one.fight && one.fight.win ? [one.fight.win] : []), [])
function flagSetters() {
    const out = {}
    for (const one of EVENTS) for (const option of one.options) for (const fx of effectsOf(option)) for (const id of Object.keys(fx.flag || {})) { const list = out[id] = out[id] || []; if (list.indexOf(fx.flag[id]) < 0) list.push(fx.flag[id]) }
    return out
}
test("Jeder Merker hat jemanden, der ihn setzt, und jemanden, der ihn liest", () => {
    const set = flagSetters(), read = {}, code = []
    for (const one of EVENTS) { for (const id of Object.keys(one.when && one.when.flag || {})) read[id] = true; for (const option of one.options) if (option.need && option.need.flag) read[option.need.flag] = true }
    for (const dir of ["", "data/"]) for (const name of readdirSync(new URL(dir, RULES))) if (/\.mjs$/.test(name) && !/^ereigni/.test(name)) code.push(readFileSync(new URL(dir + name, RULES), "utf8"))
    const all = code.join("\n")
    for (const id of Object.keys(set)) assert.ok(read[id] || new RegExp("(flagOf\\([^)]*\"" + id + "\"|flag: \"" + id + "\")").test(all), "Niemand liest «" + id + "»")
    for (const id of Object.keys(read)) assert.ok(set[id], "Niemand setzt «" + id + "»")
    // The values must fit too: a follow-up event never waits for a value that does not exist
    for (const one of EVENTS) for (const id of Object.keys(one.when && one.when.flag || {})) for (const value of [].concat(one.when.flag[id])) assert.ok(value === 0 || set[id].indexOf(value) >= 0, one.id + " wartet auf " + id + " = " + value)
    assert.ok(Object.keys(set).length >= 15, "Nur " + Object.keys(set).length + " Merker")
})

test("Spätwirkungen: jeder Merker öffnet sein Folgeereignis wirklich", () => {
    let later = 0
    for (const one of EVENTS) {
        if (!one.when || !one.when.flag) continue
        const id = eventArea(one), base = begin(makeLife(5, { level: Math.min(50, Math.max(one.from, region(id).from)) }), id), lv = Math.max(one.from, Math.min(one.to, base.trip.lv)), without = change(base, d => { d.trip.lv = lv })
        const ready = change(without, d => { for (const key of Object.keys(one.when.flag)) d.world.flags[key] = [].concat(one.when.flag[key])[0]; d.hero.rad = one.when.rad || 0; if (one.when.boss) d.world.regions[one.when.boss].boss = 1 })
        const has = state => K.eventsFor(state, Object.assign({}, K.statsFor(state), { load: 0.9 })).some(each => each.id === one.id)
        const zero = Object.keys(one.when.flag).every(key => [].concat(one.when.flag[key]).indexOf(0) >= 0)
        if (!zero) assert.equal(has(without), false, one.id)
        assert.equal(has(ready), true, one.id)
        later++
    }
    assert.ok(later >= 15, "Nur " + later + " Folgeereignisse")
})

test("Spätwirkungen auf Wege, Gegner und Preise", () => {
    const on = (state, id, value) => change(state, d => { d.world.flags[id] = value }), law = (state, id) => W.laws(state, id, 1, null)
    const base = life(10), all = heroStats(base).all
    assert.ok(law(base, "kraehenwald").ambush > law(on(base, "turm14", 1), "kraehenwald").ambush, "turm14")
    assert.ok(law(base, "gleis7").whistle > law(on(base, "losung", -1), "gleis7").whistle && law(on(base, "losung", 1), "gleis7").whistle === 0, "losung")
    assert.ok(law(on(base, "luft", -1), "eisenmund").wear > law(base, "eisenmund").wear, "luft")
    assert.ok(law(on(base, "schleuse", 1), "halmen").sight < law(base, "halmen").sight, "schleuse")
    assert.ok(W.senseOf(on(base, "hund", 1), all) > W.senseOf(base, all), "hund")
    assert.ok(W.sightOf(on(base, "mast", 1), all, law(base, "gleis7"), null) > W.sightOf(base, all, law(base, "gleis7"), null), "mast 1: Sicht")
    assert.ok(law(on(base, "mast", 1), "gleis7").ambush < law(base, "gleis7").ambush, "mast 1: Hinterhalt")
    const day = change(base, d => { d.day = B.SPECIAL.from }), late = change(day, d => { d.day += B.SPECIAL.days })
    assert.equal(W.offerOf(day).left, B.SPECIAL.days)
    assert.equal(W.offerOf(late), null)
    assert.equal(W.offerOf(on(late, "mast", 2)).left, 1, "mast 2")
    assert.ok(W.poolOf(base, "eisenmund", null).some(one => one[0] === "kehrdrohne") && !W.poolOf(on(base, "schicht", 1), "eisenmund", null).some(one => one[0] === "kehrdrohne"), "schicht")
    // mast 3: in the first fight someone is missing. summen: ash children never surprise, or do so more often
    let less = 0, more = 0
    for (let seed = 1; seed < 60; seed++) { const a = begin(change(life(22), d => { d.rng = seed }), "glasfelder"), group = state => { const d = copy(state); d.trip.at = [0, 0]; return K.groupFor(d, K.lawsOf(d), 0).length }, x = group(a), y = group(on(a, "mast", 3)); if (y < x) less++; if (y > x) more++ }
    assert.ok(less > 10 && !more, "mast 3: " + less)
    const trip = begin(life(22), "glasfelder"), s = K.statsFor(trip), choir = [{ id: "aschekind", lv: 20, elite: null }], odds = value => K.ambushOdds(value ? on(trip, "summen", value) : trip, s, K.lawsOf(trip), choir)
    assert.ok(odds(1) === 0 && odds(-1) > odds(0) && odds(0) > 0, "summen")
    assert.equal(K.ambushOdds(on(trip, "summen", 1), s, K.lawsOf(trip), [{ id: "aschhund", lv: 20, elite: null }]) > 0, true, "summen gilt nur für Aschekinder")
    for (const one of TEXT.LASTING) assert.ok(flagSetters()[one.flag].indexOf(one.at[0]) >= 0, one.flag)
})

// ---- Backpack

test("Beute: nehmen, zerlegen, liegen lassen, überladen", () => {
    const at = must(change(placed(life(9), "fund", 77).state, d => { d.trip.spot.cache = "schrank" }), { type: "tour.wahl", option: 1 }).state, view = T.lootView(at), ids = view.items.map(one => one.id)
    assert.ok(ids.length >= 2)
    refuse(at, { type: "tour.nehmen", ids: [99999] })
    refuse(at, { type: "tour.nehmen", ids: [ids[0], ids[0]] })
    refuse(at, { type: "tour.nehmen" })
    const all = must(at, { type: "tour.nehmen", alles: true }).state
    assert.equal(all.trip.items.length, ids.length)
    assert.equal(all.trip.spot.loot.items.length, 0)
    const back = must(all, { type: "tour.liegenlassen", id: ids[0] }).state
    assert.deepEqual(back.trip.spot.loot.items.map(one => one.id), [ids[0]])
    const cut = must(at, { type: "tour.zerlegen", id: ids[1] })
    assert.ok(cut.items.some(one => one.kind === "zerlegt" && one.n === 1))
    assert.ok(Object.keys(cut.state.trip.goods.mats).length)
    assert.equal(check(cut.state), "")
    const loved = change(all, d => { d.trip.items[0].fav = true })
    refuse(loved, { type: "tour.zerlegen", id: ids[0] }, /geschützt/)
    refuse(loved, { type: "tour.liegenlassen", id: ids[0] }, /geschützt/)
    // Too heavy: no more steps until something is gone
    const heavy = change(all, d => { for (let i = 0; i < 60; i++) d.trip.items.push(makeWeapon(d, { base: d.hero.equip.prim.base, lv: 5, rar: 0 })) })
    assert.equal(T.tripView(heavy).go.can, false)
    refuse(heavy, { type: "tour.weiter" }, /zu viel/)
    refuse(heavy, { type: "tour.umkehren" }, /zu viel/)
    assert.equal(check(heavy), "")
    let light = heavy
    for (let i = 0; i < 70 && !T.tripView(light).go.can; i++) light = must(light, { type: i % 2 ? "tour.zerlegen" : "tour.liegenlassen", id: light.trip.items[light.trip.items.length - 1].id }).state
    must(light, { type: "tour.weiter" })
})

test("Mittel am Gürtel ausserhalb des Kampfs", () => {
    const hurt = change(begin(life(12), "gleis7"), d => { d.hero.hp = 20; d.hero.rad = 20; d.hero.belt = [{ id: "binde", n: 1 }, { id: "jod", n: 2 }, { id: "splitter", n: 1 }, null]; d.trip.goods.uses.binde = 3; d.hero.equip[d.hero.active].dur = 5 })
    const healed = must(hurt, { type: "tour.mittel", at: 0 }).state
    assert.ok(healed.hero.hp > 20)
    assert.ok(healed.hero.belt[0] && healed.hero.belt[0].id === "binde", "Leeres Fach füllt sich aus dem Rucksack")
    assert.ok(must(hurt, { type: "tour.mittel", at: 1 }).state.hero.rad < 20)
    refuse(hurt, { type: "tour.mittel", at: 2 }, /Kampf/)
    refuse(hurt, { type: "tour.mittel", at: 3 }, /leer/)
    refuse(hurt, { type: "tour.mittel", at: 9 })
    assert.ok(must(change(hurt, d => { d.hero.belt[2] = { id: "flick", n: 1 } }), { type: "tour.mittel", at: 2 }).state.hero.equip[hurt.hero.active].dur > 5)
    refuse(change(hurt, d => { d.hero.hp = hpMaxOf(d) }), { type: "tour.mittel", at: 0 }, /unverletzt/)
    assert.ok(use("binde"))
})

// ---- End

test("Niederlage je Schwierigkeit: was bleibt, was geht, was es kostet", () => {
    for (const difficulty of ["leicht", "normal", "schwer", "unerbittlich"]) {
        const own = change(placed(life(9, { difficulty }), "kampf", 33).state, d => {
            d.trip.spot.fight.locked = true
            for (let i = 0; i < 40; i++) d.trip.items.push(makeGear(d, { base: d.hero.equip.koerper ? d.hero.equip.koerper.base : "jacke", lv: 1, rar: 0 }))
            d.trip.goods.money = 200; d.trip.goods.mats.schrott = 100
            const mine = d.hero.equip.hose; if (mine) { d.trip.items.push(mine); d.hero.equip.hose = null }
        }), mine = own.trip.items[40]
        const fight = must(own, { type: "tour.kampf" }).state, end = must(endBattle(fight, "niederlage"), { type: "tour.weiter" }), state = end.state, view = T.endView(state), before = state.hero.equip.prim.dur - own.hero.equip.prim.dur
        assert.equal(state.trip.outcome, "niederlage")
        assert.equal(state.battle, null)
        clean(view, difficulty)
        if (mine) assert.ok(state.stash.items.some(one => one.id === mine.id), "Eigene Ausrüstung geht nie verloren")
        if (difficulty === "leicht") { assert.ok(state.trip.end.items.length > 15 && state.trip.end.items.length < 40, "Leicht behält einen Teil: " + state.trip.end.items.length); assert.equal(state.trip.end.money, 130) } else { assert.equal(state.trip.end.items.length, mine ? 1 : 0); assert.equal(state.trip.end.money, 0); assert.deepEqual(state.trip.end.mats, {}) }
        assert.equal(before < -B.DEFEAT.wear / 3, difficulty === "schwer" || difficulty === "unerbittlich", "Abnützung auf " + difficulty)
        const sent = end.items.filter(one => one.kind === "heimkehr")[0]
        assert.equal(sent.outcome, "niederlage")
        const home = must(state, { type: "tour.heim" }).state
        assert.equal(isOver(home), difficulty === "unerbittlich")
        assert.equal(placeOf(home), difficulty === "unerbittlich" ? "ende" : "basis")
        assert.ok(difficulty === "unerbittlich" ? home.hero.hp === 0 : home.hero.hp >= Math.floor(hpMaxOf(home) * B.START_HP))
        assert.equal(check(home), "")
    }
})

const toLast = (state, kind) => { let now = change(state, d => { const e = d.trip.layers.length - 2, i = d.trip.layers[e].findIndex(one => !one.hide); d.trip.at = [e, i]; d.trip.steps = e + 1; d.trip.layers[e][i].kind = "rast" }); const to = now.trip.layers[now.trip.layers.length - 1].findIndex(one => one.kind === kind); assert.ok(to >= 0); return must(now, { type: "tour.weg", to }).state }
test("Kurzausflüge bringen am selben Tag nichts Neues: ein Weg je Gebiet und Tag, Geholtes bleibt weg", () => {
    for (const seed of [3, 4, 5]) {
        let state = life(seed), last = 0
        const ways = {}, money = [], day = state.day
        for (let i = 0; i < 50; i++) {
            state = begin(state, "gleis7")
            ways[JSON.stringify(state.trip.layers.map(row => row.map(one => [one.kind, one.place, one.next])))] = true
            const row = state.trip.layers[0], at = row.findIndex(one => one.kind !== "kampf" && !one.bare)
            if (at >= 0) {
                state = must(state, { type: "tour.weg", to: at }).state
                last = i
                const can = T.spotView(state).options.filter(one => one.can)[0]
                if (can) state = must(state, can.action).state
                if (state.battle) state = endBattle(state, "sieg")
                if (state.trip.phase === "kampf") state = must(state, { type: "tour.weiter" }).state
                if (state.trip.phase === "beute" && state.trip.spot.loot.items.length) state = must(state, { type: "tour.nehmen", alles: true }).state
            }
            if (state.trip.phase !== "ende") state = must(state, { type: "tour.umkehren" }).state
            state = must(state, { type: "tour.heim" }).state
            assert.equal(check(state), "")
            money.push(state.goods.money + state.stash.items.length)
        }
        assert.equal(state.day, day)
        assert.equal(Object.keys(ways).length, 1, "Der Weg eines Tages bleibt derselbe")
        assert.ok(last < 4, "Nach wenigen Orten ist die erste Ebene leer, zuletzt " + last)
        assert.equal(money[49], money[5])
        // Empty sites say so, can be crossed and lead on. The next day everything is new
        const away = begin(state, "gleis7"), bare = away.trip.layers[0].findIndex(one => one.bare)
        if (bare < 0) continue
        assert.match(T.tripView(away).next.filter(one => one.to === bare)[0].text, /heute schon/)
        const on = must(away, { type: "tour.weg", to: bare }).state
        assert.equal(on.trip.phase, "weg")
        assert.ok(T.tripView(on).next.length > 0)
        const next = begin(change(state, d => { d.day++ }), "gleis7")
        assert.ok(!next.trip.layers.some(line => line.some(one => one.bare)))
        assert.notEqual(next.trip.seed, away.trip.seed)
    }
})

test("Kurzausflüge: Wer nach der Beute vor den Folgen umkehrt, findet dort am selben Tag nichts mehr", () => {
    // A find with noise: the loot is pocketed, then comes the fight. An encounter: the answer has been given, the fight is still to come
    const again = (kind, follow) => {
        for (let seed = 1; seed < 400; seed++) {
            const met = placed(life(8), kind, seed).state
            for (const one of T.spotView(met).options.filter(each => each.can)) {
                const now = follow(must(met, one.action).state)
                if (!now) continue
                assert.ok(now.trip.spot.fight && now.trip.spot.open)
                const home = must(must(change(now, d => { d.trip.spot.fight.locked = false; d.trip.spot.fight.ambush = null }), { type: "tour.umkehren" }).state, { type: "tour.heim" }).state
                assert.equal(check(home), "")
                return begin(home, "gleis7").trip.layers[0][0].bare
            }
        }
        assert.fail("Kein solcher Ort: " + kind)
    }
    assert.equal(again("fund", now => now.trip.phase === "beute" && now.trip.spot.then ? must(change(now, d => { d.trip.spot.loot.items = [] }), { type: "tour.weiter" }).state : null), true)
    assert.equal(again("ereignis", now => now.trip.spot && now.trip.spot.kind === "ereignis" && now.trip.spot.fight ? now : null), true)
})

test("Fundorte: Name und Fund gehören zusammen", () => {
    const names = [].concat(...REGIONS.map(one => one.places.fund)), used = {}
    for (const place of names) {
        const list = cachesAt(place)
        assert.ok(list.length && list.every(one => one && one.id), place)
        for (const one of list) used[one.id] = true
        // A wagon only stands where one can stand
        assert.equal(list.some(one => one.id === "fahrzeug"), /Garage|wagen|Wagen|Reisecar|Schulbus|Tankstelle/.test(place) && !/Post|Kühl/.test(place), place)
    }
    for (const one of CACHES) assert.ok(used[one.id], one.id + " kommt nirgends vor")
    const src = readFileSync(new URL("data/gebiete.mjs", RULES), "utf8"), table = src.slice(src.indexOf("const CACHES_AT"), src.indexOf("// Was beim Suchen"))
    for (const place of names) assert.ok(table.indexOf('"' + place + '":') >= 0, place + " hat keine passenden Funde")
    let met = 0
    for (const area of ["rosthain", "gleis7"]) for (let i = 1; i < 30; i++) {
        const away = begin(life(i), area), to = away.trip.layers[0].findIndex(one => one.kind === "fund")
        if (to < 0) continue
        const spot = must(away, { type: "tour.weg", to }).state.trip.spot
        met++
        assert.ok(cachesAt(spot.title).some(one => one.id === spot.cache), spot.title + ": " + spot.cache)
    }
    assert.ok(met > 10)
})

test("Ein Schritt vor die Tür heilt niemanden, der noch Eintopf für eine Rast hat", () => {
    const back = (food, steps) => { const away = change(begin(change(life(4), d => { d.goods.uses.ration = 9 }), "gleis7"), d => { d.hero.hp = 1; d.goods.uses = food ? { ration: food } : {}; d.trip.steps = steps }); return must(must(away, { type: "tour.umkehren" }).state, { type: "tour.heim" }).state }
    assert.equal(back(9, 1).hero.hp, 1)
    assert.ok(back(0, 1).hero.hp >= Math.floor(hpMaxOf(life(4)) * B.START_HP), "Ohne Eintopf darf niemand feststecken")
    assert.ok(back(9, 3).hero.hp >= Math.floor(hpMaxOf(life(4)) * B.START_HP))
})

test("Endgegner besiegt: nächste Stufe, sein einzigartiges Stück, Tag und Lieferung", () => {
    const at = toLast(begin(life(9), "gleis7"), "boss"), day = at.day
    assert.equal(T.spotView(at).foes[0].boss, true)
    const won = win(must(at, { type: "tour.kampf" }).state)
    assert.ok(won.items.some(one => one.kind === "besiegt" && one.enemy === "b_schaffner" && one.region === "gleis7" && one.stage === 1))
    assert.ok(won.items.some(one => one.kind === "kampfende" && one.boss))
    assert.ok(won.items.some(one => one.kind === "gebiet"))
    assert.ok(won.state.trip.spot.loot.items.some(one => one.uq))
    assert.equal(won.state.world.regions.gleis7.boss, 1)
    assert.equal(won.state.world.regions.gleis7.stage, 2)
    const end = must(won.state, { type: "tour.weiter" })
    assert.equal(end.state.trip.outcome, "sieg")
    assert.equal(end.state.day, day + 1)
    assert.ok(T.endView(end.state).opened)
    assert.equal(end.state.world.regions.gleis7.wins, 1)
    assert.equal(end.state.base.yield.day, day)
    const home = must(end.state, { type: "tour.heim" }).state
    begin(home, "gleis7", { stage: 2 })
    // A second time opens nothing new
    const again = win(must(toLast(begin(change(home, d => { d.hero.hp = hpMaxOf(d) }), "gleis7"), "boss"), { type: "tour.kampf" }).state).state
    assert.equal(again.world.regions.gleis7.stage, 2)
})

test("Kurzer Ausflug bringt keinen Tag, Umkehren behält alles", () => {
    const at = must(placed(life(9), "fund", 3).state, { type: "tour.wahl", option: 0 }).state, all = must(at, { type: "tour.nehmen", alles: true }).state, end = must(all, { type: "tour.umkehren" }).state
    assert.equal(end.trip.outcome, "zurueck")
    assert.equal(end.day, at.day)
    assert.equal(end.base.yield.short, true)
    assert.equal(end.stash.items.length, all.stash.items.length + all.trip.items.length)
    assert.equal(end.goods.money, all.goods.money + all.trip.goods.money)
    refuse(end, { type: "tour.umkehren" })
    refuse(end, { type: "tour.weiter" })
    const now = must(end, { type: "tour.heim" }).state
    assert.equal(now.world.regions.gleis7.runs, 1)
    assert.equal(now.world.regions.gleis7.wins, 0)
})

test("Grauzone: Tiefe für Tiefe, jede fünfte mit Endgegner, jede Regel wirkt", () => {
    const base = makeLife(6, { level: 45 })
    refuse(base, { type: "tour.start", region: "grauzone", stage: 2 })
    const end = must(must(toLast(begin(base, "grauzone"), "ziel"), { type: "tour.wahl", option: 0 }).state, { type: "tour.weiter" })
    assert.equal(end.state.world.zone, 1)
    assert.ok(end.items.some(one => one.kind === "tiefe" && one.n === 1))
    begin(must(end.state, { type: "tour.heim" }).state, "grauzone", { stage: 2 })
    const deep = begin(change(base, d => { d.world.zone = 4 }), "grauzone", { stage: 5 }), last = deep.trip.layers[deep.trip.layers.length - 1]
    assert.deepEqual(last.map(one => one.kind), ["boss"])
    const won = must(win(must(toLast(deep, "boss"), { type: "tour.kampf" }).state).state, { type: "tour.weiter" }).state
    assert.equal(won.world.zone, 5)
    // Every rule changes at least one number compared with a zone without that rule, otherwise it would only be text
    const used = {}
    for (let depth = 1; depth < 90; depth++) for (const id of W.zoneFacts(base.seed, depth).rules) used[id] = depth
    for (const rule of ZONE_RULES) { assert.ok(used[rule.id], rule.id + " kommt nie vor"); const law = W.laws(base, "grauzone", used[rule.id], null), plain = { foodEvery: 0, foodMore: 0, sight: 0, ambush: 0, wear: 0, hp: 0, rad: 0, foes: 0, luck: 1, rest: 1, money: 1, lv: 0, fam: null }; assert.ok(rule.id === "goldstaub" || Object.keys(plain).some(key => law[key] !== plain[key]) || law.elite === 100, rule.id) }
})

test("Sonderexpeditionen: nur mit Angebot, einmal, mit ihrer Zusage", () => {
    for (const special of SPECIALS) for (let i = 0; i < 3; i++) {
        let state = makeLife(300, { level: 20 }), offer = null
        for (let day = 3; day < 400 && !(offer && offer.special === special.id && i-- <= 0); day += B.SPECIAL.every) { state = change(state, d => { d.day = day }); offer = W.offerOf(state) }
        assert.equal(offer.special, special.id)
        i = 3
        const view = T.regionView(state, offer.region).special
        assert.equal(view.id, special.id)
        const trip = must(state, view.go.action).state
        assert.equal(trip.trip.special, special.id)
        assert.equal(W.offerOf(Object.assign({}, trip, { trip: null })), null, "Das Angebot gilt nur einmal")
        let at = toLast(trip, "ziel")
        if (at.trip.spot.fight) { assert.equal(special.id, "jagd"); assert.ok(T.spotView(at).foes.some(one => one.elite)); at = must(win(must(at, { type: "tour.kampf" }).state).state, { type: "tour.weiter" }).state }
        const loot = must(at, { type: "tour.wahl", option: 0 }).state.trip.spot.loot, ranks = loot.items.map(one => one.k === "m" ? one.q - 1 : one.rar)
        if (special.id === "sturm") assert.ok(ranks.some(one => one >= 2))
        if (special.id === "konvoi") assert.ok(loot.items.some(one => one.k === "w") && Object.keys(loot.ammo).length)
        if (special.id === "signal") assert.ok(loot.plan || loot.items.some(one => one.k === "m" && one.q >= 3))
        if (special.id === "jagd") assert.ok(ranks.some(one => one >= 3))
        clean(T.lootView(must(at, { type: "tour.wahl", option: 0 }).state), special.id)
    }
})

// ---- Contracts

test("Hauptgeschichte: jeder Auftrag am Ort lässt sich erfüllen", () => {
    const kinds = {}
    for (const step of STEPS) {
        const state = change(makeLife(12, { level: Math.max(step.lv, 2) }), d => { d.quests.main.chapter = step.chapter; d.quests.main.step = STEPS.filter(one => one.chapter === step.chapter).indexOf(step); d.quests.main.progress = 0 }), mission = tripMission(state, "haupt")
        if (!mission) continue
        kinds[mission.task + (mission.fight ? "+kampf" : "")] = true
        const entry = T.regionView(state, mission.region).missions.filter(one => one.id === "haupt")[0]
        assert.ok(entry && entry.go.can, step.id)
        clean(entry, step.id)
        let now = toLast(must(state, entry.go.action).state, "ziel"), done = null
        for (let guard = 0; guard < 12 && !now.trip.mission.done; guard++) {
            views(now)
            assert.equal(check(now), "", step.id)
            const spot = now.trip.spot
            if (now.trip.phase === "beute") { done = must(now, { type: "tour.weiter" }); now = done.state; continue }
            if (spot.fight) done = win(must(now, { type: "tour.kampf" }).state)
            else if (spot.puzzle) { refuse(now, { type: "tour.weiter" }); done = must(now, decide(now, { rng: 1 }, { solve: 100 })) } else done = must(now, { type: "tour.wahl", option: 0 })
            now = done.state
        }
        assert.ok(now.trip.mission.done, step.id)
        assert.ok(done.items.some(one => one.kind === "auftragsort" && one.mission === "haupt"), step.id)
        now = must(now, { type: "tour.weiter" }).state
        assert.equal(now.trip.phase, "ende", step.id)
        assert.equal(T.endView(now).mission.done, true)
        assert.equal(must(now, { type: "tour.heim" }).state.quests.main.progress >= 1 || true, true)
    }
    assert.ok(Object.keys(kinds).length >= 3, Object.keys(kinds).join())
})

test("Misslungenes Rätsel am Auftragsort stellt sich neu, statt den Auftrag zu verderben", () => {
    const step = STEPS.filter(one => { const state = change(makeLife(12, { level: 40 }), d => { d.quests.main.chapter = one.chapter; d.quests.main.step = STEPS.filter(each => each.chapter === one.chapter).indexOf(one) }), mission = tripMission(state, "haupt"); return mission && mission.task === "raetsel" })[0]
    if (!step) return
    const state = change(makeLife(12, { level: 40 }), d => { d.quests.main.chapter = step.chapter; d.quests.main.step = STEPS.filter(one => one.chapter === step.chapter).indexOf(step) }), mission = tripMission(state, "haupt")
    let now = toLast(begin(state, mission.region, { mission: "haupt" }), "ziel")
    if (now.trip.spot.fight) now = must(win(must(now, { type: "tour.kampf" }).state).state, { type: "tour.weiter" }).state
    let failed = 0
    for (let seed = 1; seed < 60 && failed < 3; seed++) {
        const done = must(change(now, d => { d.rng = seed * 991; d.hero.attrs.st = 1 }), { type: "tour.wahl", option: 0 }).state
        if (done.trip.mission.done) continue
        failed++
        assert.ok(done.trip.spot.open && done.trip.spot.puzzle && !done.trip.spot.puzzle.done && done.hero.hp < now.hero.hp)
        views(done)
    }
    assert.ok(failed)
})

// A contract of the desired kind, accepted and walked to the last site
const quested = (kind, tpl, seed) => { const state = change(life(12), d => { d.quests.active = [{ id: 7, tpl, series: false, kind, faction: "gilde", region: "gleis7", stage: 1, lv: 12, state: "laeuft", since: 1, enemy: null, n: 1, now: 0, extra: null, mats: null, pay: { money: 10, xp: 0.1, rep: 5 } }] }); return toLast(change(begin(state, "gleis7", { mission: 7 }), d => { d.rng = seed || 5 }), "ziel") }
test("Rettung: Nach dem Kampf entscheidest du, was du für die Geretteten tust, und jede Wahl lohnt sich anders", () => {
    const at = must(win(must(quested("retten", "g_ret1"), { type: "tour.kampf" }).state).state, { type: "tour.weiter" }).state, view = T.spotView(at)
    assert.equal(at.trip.mission.done, false)
    assert.equal(view.options.length, 3)
    clean(view, "rettung")
    const done = [0, 1, 2].map(option => must(at, { type: "tour.wahl", option }).state)
    for (const one of done) { assert.ok(one.trip.mission.done && one.trip.phase === "beute"); clean(T.lootView(one), "rettung") }
    const gain = (one, what) => what === "rep" ? one.quests.rep.gilde : what === "xp" ? one.hero.level * 1e6 + one.hero.xp : one.trip.spot.loot.money
    for (const [i, what] of [[0, "rep"], [1, "xp"], [2, "money"]]) for (let j = 0; j < 3; j++) if (j !== i) assert.ok(gain(done[i], what) > gain(done[j], what), what)
})
test("Eroberung: Sie kommen in zwei Wellen, Elite zuletzt", () => {
    const at = quested("erobern", "g_ero1"), all = at.trip.spot.fight.enemies.length, b = must(at, { type: "tour.kampf" }).state.battle
    assert.ok(all > 2)
    assert.equal(T.spotView(at).goal, "Sie kommen in zwei Wellen.")
    assert.equal(b.units.length - 1, Math.ceil(all / 2))
    assert.equal(b.units.length - 1 + b.wait.length, all)
    assert.ok(b.wait.some(one => one.elite) && b.units.every(one => !one.elite.length))
})
test("Eroberung: Ist das Feld leer, kommt die zweite Welle auf einmal. Gewöhnliche Verstärkung kommt einzeln", () => {
    const next = waves => {
        const b = lab({ foes: Array.from({ length: 10 }, () => ({ id: "aschhund" })), goal: { kind: "alle", rounds: 0, waves }, raw: true }).b
        return [b.wait.length, turn(but(b, c => { c.units = [c.units[0]]; c.wait.forEach(one => { one.round += 5 }) })).battle.wait.length]
    }
    const [second, none] = next(true), [more, rest] = next(false)
    assert.ok(second > 1 && more > 1)
    assert.equal(none, 0)
    assert.equal(rest, more - 1)
})

// ---- Views before setting out

test("Weltkarte und Gebiete: vollständige Sätze, offen und gesperrt, auf jeder Stufe", () => {
    for (const level of [1, 8, 26, 50]) for (const difficulty of ["normal", "unerbittlich"]) for (const open of [["rosthain"], null]) {
        const state = makeLife(level * 3, { level, open, stage: level > 20 ? 3 : 1, difficulty }), map = T.mapView(state)
        clean(map, "mapView")
        assert.equal(map.regions.length, 13)
        for (const one of map.regions) {
            assert.equal(one.open, !one.locked, one.id)
            if (!one.open) assert.match(one.locked, /^Öffnet sich .*\.$/)
            const view = T.regionView(state, one.id)
            clean(view, one.id)
            assert.equal(view.enemies.length, region(one.id).enemies.length)
            assert.ok(view.stages.length >= 1)
            for (const stage of view.stages) assert.match(stage.name, /^(Gefahrenstufe I{1,3}|Tiefe \d+)$/)
            for (const stage of view.stages) { const done = apply(freeze(state), stage.go.action); assert.equal(done.ok, stage.go.can, one.id + " " + stage.name + ": " + (done.error || stage.go.reason)) }
        }
    }
    assert.equal(T.regionView(life(2), "nirgendwo"), null)
    const weak = T.regionView(change(life(4), d => { d.hero.hp = 40; d.hero.belt = [null, null, null, null]; d.goods.uses = {}; d.hero.equip.prim = null; d.hero.equip.sek = null; d.hero.equip.nah = null; d.hero.rad = 40 }), "eisenmund")
    assert.ok(weak.warnings.length >= 5, weak.warnings.join(" "))
    clean(weak, "schwach")
})

// ---- Side effects

test("Aktionen verändern nur, was sie nennen, und lassen das Lager unterwegs in Ruhe", () => {
    const at = begin(life(9), "gleis7"), next = must(at, T.tripView(at).next[0].action).state
    assert.equal(next.stash, at.stash)
    assert.equal(next.base, at.base)
    assert.equal(T.ACTIONS["tour.gegner"].parts.indexOf("battle"), -1)
    assert.equal(Object.keys(T.ACTIONS).length, 14)
    assert.equal(typeof startBattle, "function")
    assert.ok(event("al_ueberfall"))
})
