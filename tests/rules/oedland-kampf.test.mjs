// WASTELAND, combat: preview equals execution, actions, abilities, remedies, conditions, spaces, obstacles, objectives, completion, check of saved fights.
// Run: node --test tests/rules/oedland-kampf.test.mjs · Equipment properties: oedland-kampf-wirkung · Enemies: oedland-kampf-gegner · Targets: oedland-kampf-balance
import test from "node:test"
import assert from "node:assert/strict"
import * as K from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { ABILITY, COST, DEVICE, HIT, HURT, RAGE, SHOCK_AP, STEALTH, ZONE } from "../../modules/ch.paperhub.oedland/rules/balance/kampf.mjs"
import { ABILITIES, OBJECTS, STATUS, ZONES } from "../../modules/ch.paperhub.oedland/rules/data/faehigkeiten.mjs"
import { USES } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { TALENTS } from "../../modules/ch.paperhub.oedland/rules/data/talente.mjs"
import { GROUNDS, coverOf, gridOf, reach, sight } from "../../modules/ch.paperhub.oedland/rules/kampfkarte.mjs"
import { afflict } from "../../modules/ch.paperhub.oedland/rules/kampfkern.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { but, freeze, lab, many, seedOf, turn } from "../../tools/oedland/kampflabor.mjs"
import { STYLES, choose, fight, makeFighter, makeWish } from "../../tools/oedland/spieler.mjs"

const HIT_ME = { type: "angriff", uid: 2 }, WAIT = { type: "ende" }, BIG = 1e6
const rag = (x, y, more) => Object.assign({ id: "pluenderer", x, y, hp: BIG, ausw: 0 }, more)
const foe = (b, uid) => b.units.find(u => u.uid === uid) || null
const of = (items, kind) => items.filter(one => one.kind === kind)
const entry = (b, uid) => K.attackOptions(b).find(t => t.uid === (uid || 2))
const landed = r => of(r.items, "angriff").some(one => one.by === 1 && one.hits > 0)
const knows = (...list) => { const out = {}; for (const id of list) out[TALENTS.find(one => one.grants === id).id] = 1; return out }
const skill = (id, more) => Object.assign({ type: "faehigkeit", id }, more)
const near = (a, b, gap, what) => assert.ok(Math.abs(a - b) <= gap, `${what || ""} ${a} statt ${b} (±${gap})`)
const more = (a, b, what) => assert.ok(a > b, `${what || ""} ${a} sollte über ${b} liegen`)
// Nothing that must never appear on the screen
function clean(value, path = "") {
    if (typeof value === "number") assert.ok(Number.isFinite(value), path + " ist keine Zahl")
    else if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|null|\{\w+\}|!|ß/.test(value), path + ": " + value)
    else if (value === undefined) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) clean(value[key], path + "." + key)
}

// ---- Preview and execution

// Carries out a blow many times and compares with the preview: hit rate, critical hits, limits, mean damage
function agrees(name, b, action, e, n = 420) {
    const runs = many(b, action, n).runs, sum = { hits: 0, dmg: 0, sq: 0 }
    for (const r of runs) {
        let hits = 0, dmg = 0, crit = false, shots = 0
        for (const one of of(r.items, "angriff")) if (one.by === 1 && one.to[0] === e.uid) { hits += one.hits; dmg += one.dmg; shots += one.shots; crit = crit || one.crit }
        assert.equal(shots, e.shots, name + ": Schüsse")
        assert.equal(r.battle.units[0].ap, b.units[0].ap - e.ap, name + ": Aktionspunkte")
        if (hits) { assert.ok(dmg >= Math.min(e.min, e.total[0]) * hits, name + ": unter dem Kleinsten"); assert.ok(dmg <= Math.max(e.critMax * hits, e.total[1] * 3), name + ": über dem Grössten") }
        if (hits === e.shots && !crit) assert.ok(dmg >= e.total[0] && dmg <= e.total[1], `${name}: ${dmg} nicht in ${e.total}`)
        sum.hits += hits; sum.dmg += dmg; sum.sq += dmg * dmg
    }
    const p = e.chance / 100, tries = n * e.shots, mean = sum.dmg / n, wide = Math.sqrt(Math.max(0, sum.sq / n - mean * mean) / n)
    near(sum.hits / tries, p, 4.2 * Math.sqrt(p * (1 - p) / tries) + 0.006, name + ": Trefferquote")
    near(mean, e.expect, 4.2 * wide + e.expect * 0.02 + 0.1, name + ": mittlerer Schaden")
}
const SHOTS = [
    ["offen", { weapon: { base: "g_steppe" } }],
    ["halbe Deckung", { weapon: { base: "g_steppe" }, foes: [rag(4, 3)], objects: [["kiste", 4, 4]] }],
    ["volle Deckung schräg", { weapon: { base: "g_langohr" }, foes: [rag(4, 3)], objects: [["mauer", 5, 4]], at: { x: 5, y: 7 } }],
    ["zu weit weg", { weapon: { base: "g_steppe" }, foes: [rag(4, 0)] }],
    ["im Busch, verraucht", { weapon: { base: "g_langohr" }, foes: [rag(4, 3)], zones: [["busch", 4, 3], ["rauch", 4, 5]] }],
    ["drei Schuss", { weapon: { base: "a_naeh" } }],
    ["fünf Schuss, Rüstung", { weapon: { base: "a_mahl" }, lv: 24, foes: [rag(4, 4, { id: "schreiter" })] }],
    ["Verhüllt, ein Schuss", { weapon: { base: "g_steppe" }, foes: [rag(4, 4, { elite: "verhuellt" })] }],
    ["Verhüllt, drei Schuss", { weapon: { base: "a_naeh" }, foes: [rag(4, 4, { elite: "verhuellt" })] }],
    ["aus dem Verborgenen", { weapon: { base: "g_steppe" }, hidden: true }],
    ["markiert, geblendet, zornig", { weapon: { base: "g_steppe" }, status: { blind: 1, zorn: 2 }, foes: [rag(4, 3, { status: { mark: 2 } })] }],
    ["Adlerauge gegen Eisern", { weapon: { base: "p_grenzer" }, status: { adler: 2 }, foes: [rag(4, 3, { status: { eisen: 2 } })] }],
    ["Energie gegen Maschine", { weapon: { base: "e_glimmer" }, foes: [rag(4, 4, { id: "kehrdrohne" })] }],
    ["Schild aus der Ferne", { weapon: { base: "g_steppe" }, foes: [rag(4, 3, { id: "tuersteher" })] }],
    ["Hinter der Autotür", { weapon: { base: "g_steppe" }, foes: [rag(4, 3), rag(5, 3, { id: "tuersteher" })] }],
    ["Tarnnetz", { weapon: { base: "g_steppe" }, foes: [rag(4, 4, { id: "fernblick" })] }],
    ["Schwarm", { weapon: { base: "p_doppel" }, foes: [rag(4, 5, { id: "motten" })] }],
    ["Boss", { weapon: { base: "g_steppe" }, foes: [rag(4, 4, { id: "b_borke" })] }],
    ["Klinge", { weapon: { base: "n_machete" }, slot: "nah", foes: [rag(4, 6)] }],
    ["Speer über ein Feld", { weapon: { base: "n_speer" }, slot: "nah", foes: [rag(4, 5)] }],
    ["Fäuste", { weapon: false, hand: "nah", foes: [rag(4, 6)] }]
]
for (const [name, wish] of SHOTS) test("Vorschau gleich Ausführung: " + name, () => { const b = lab(wish).b, e = entry(b); assert.equal(e.reason, ""); agrees(name, b, HIT_ME, e) })

const STRIKES = {
    gezielt: { foes: [rag(4, 3)], objects: [["kiste", 4, 4]] }, dauerfeuer: { weapon: { base: "a_naeh" } }, wuchtschlag: { weapon: { base: "n_machete" }, slot: "nah", foes: [rag(4, 6)] },
    ansturm: { weapon: { base: "n_machete" }, slot: "nah", foes: [rag(4, 3)] }, rundum: { weapon: { base: "n_machete" }, slot: "nah", foes: [rag(4, 6), rag(5, 6)] }, kehlschnitt: { weapon: { base: "n_messer" }, slot: "nah", hidden: true, foes: [rag(4, 6)] }
}
for (const id of Object.keys(STRIKES)) test("Vorschau gleich Ausführung: " + id, () => {
    const b = lab(Object.assign({ talents: knows(id), ap: 20 }, STRIKES[id])).b, v = K.abilityOptions(b, id)
    assert.equal(v.reason, "")
    const target = id === "rundum" ? v.targets[0].hits.find(t => t.uid === 2) : v.targets.find(t => t.uid === 2)
    agrees(id, b, skill(id, { uid: 2 }), target, 300)
})
test("Vorschau gleich Ausführung: Sechste Kugel im Dauerfeuer", () => {
    const b = but(lab({ weapon: { uq: "u_mira" }, lv: 20, talents: knows("dauerfeuer"), ap: 20, foes: [rag(4, 4, { ausw: 40 })] }).b, c => { c.kit.used.shots = 4 }), e = K.abilityOptions(b, "dauerfeuer").targets[0], runs = many(b, skill("dauerfeuer", { uid: 2 }), 300).runs
    near(runs.reduce((n, r) => n + of(r.items, "angriff").reduce((m, one) => m + one.dmg, 0), 0) / 300, e.expect, e.expect * 0.12)
})
test("Chance zu besiegen stimmt", () => {
    for (const [wish, hp] of [[{ weapon: { base: "g_steppe" } }, 30], [{ weapon: { base: "g_steppe" } }, 42], [{ weapon: { base: "a_naeh" } }, 30], [{ weapon: { base: "a_naeh" } }, 45], [{ weapon: { base: "p_doppel" } }, 40]]) {
        const b = lab(Object.assign({}, wish, { foes: [rag(4, 4, { hp }), rag(8, 0)] })).b, e = entry(b)
        near(many(b, HIT_ME, 400).rate(r => !foe(r.battle, 2)), e.kills / 100, 0.1, `${wish.weapon.base} gegen ${hp}`)
    }
})
test("Vorschau von einem anderen Feld entspricht dem Angriff nach dem Gehen", () => {
    const b = lab({ weapon: { base: "g_nadel" }, lv: 20, ap: 20, foes: [rag(4, 2, { ausw: 50 }), rag(1, 3)], objects: [["kiste", 4, 3], ["mauer", 2, 4]], zones: [["schlamm", 3, 6]] }).b
    let seen = 0
    for (const m of K.moveOptions(b)) {
        const there = K.act(b, { type: "zug", x: m.x, y: m.y }).battle
        assert.equal(there.units[0].ap, 20 - m.ap)
        assert.deepEqual(K.attackOptions(b, { x: m.x, y: m.y }), K.attackOptions(there))
        seen++
    }
    more(seen, 40)
})
test("Explosionen treffen in den angezeigten Grenzen und genau die angezeigten Einheiten", () => {
    const b = lab({ belt: ["splitter", "brandsatz", "stoerdose"], talents: knows("stoerimpuls"), ap: 60, foes: [rag(4, 5), rag(5, 5, { id: "motten" }), rag(6, 4)] }).b
    const check = (view, action) => {
        for (const t of view.targets.filter(one => one.hits.length).slice(0, 12)) for (const r of many(b, Object.assign({ x: t.x, y: t.y }, action), 6).runs) {
            const boom = of(r.items, "explosion")[0]
            assert.deepEqual(boom.hits.map(h => h.uid), t.hits.map(h => h.uid))
            for (const h of boom.hits) { const p = t.hits.find(one => one.uid === h.uid); assert.ok(h.dmg >= p.min && h.dmg <= p.max) }
        }
    }
    for (const at of [0, 1, 2]) check(K.useOptions(b, at), { type: "mittel", at })
    check(K.abilityOptions(b, "stoerimpuls"), skill("stoerimpuls"))
})

// ---- Actions

test("Jede Aktion kostet, was die Ansicht sagt, und verändert ihre Eingabe nie", () => {
    const b = lab({ weapon: { base: "g_steppe" }, blade: "n_messer", belt: ["binde", "wachmacher", "rauch", "koeder"], hp: 0.5, ap: 12, foes: [{ id: "aschhund", x: 4, y: 3 }] }).b, before = JSON.stringify(b), low = but(b, c => { c.kit.weapons.prim.rounds = 1 })
    const pays = (from, action, ap, gain) => { const r = K.act(from, action); assert.ok(r.ok, JSON.stringify(action) + " " + r.error); assert.equal(r.battle.units[0].ap, from.units[0].ap - ap + (gain || 0), action.type); clean(r.items); return r.battle }
    pays(b, HIT_ME, entry(b).ap)
    pays(low, { type: "nachladen" }, K.reloadView(low).ap)
    pays(b, { type: "deckung" }, K.duckView(b).ap)
    pays(b, { type: "wechsel", to: "nah" }, K.swapView(b, "nah").ap)
    pays(b, { type: "mittel", at: 0 }, K.useOptions(b, 0).ap)
    pays(b, { type: "mittel", at: 1 }, K.useOptions(b, 1).ap, 3)
    pays(b, { type: "mittel", at: 2, x: 4, y: 5 }, K.useOptions(b, 2).ap)
    pays(b, { type: "mittel", at: 3, x: 4, y: 5 }, K.useOptions(b, 3).ap)
    assert.equal(JSON.stringify(b), before)
})
test("Nachladen füllt genau aus dem Vorrat", () => {
    const b = but(lab({ weapon: { base: "g_steppe" } }).b, c => { c.kit.weapons.prim.rounds = 2; c.kit.ammo.lang = 3 }), v = K.reloadView(b), r = K.act(b, { type: "nachladen" }).battle
    assert.deepEqual([v.add, r.kit.weapons.prim.rounds, r.kit.ammo.lang], [3, 5, 0])
    assert.match(K.act(r, { type: "nachladen" }).error, /Keine .* mehr/)
    assert.match(K.act(but(r, c => { c.kit.weapons.prim.rounds = 0 }), HIT_ME).error, /Keine .* mehr/)
})
test("Unsinn und Unmögliches wird mit einem Satz abgelehnt", () => {
    const b = lab({ weapon: { base: "g_steppe" }, foes: [rag(4, 0)], talents: knows("gezielt") }).b
    for (const action of [null, 7, {}, { type: "tanzen" }, { type: "toString" }, { type: "zug", x: 99, y: -1 }, { type: "zug" }, { type: "angriff", uid: 77 }, { type: "wechsel", to: "constructor" }, { type: "mittel", at: "a" }, { type: "mittel", at: 0 }, skill("nichts"), skill("gezielt", { uid: 99 }), skill("mine"), { type: "flucht" }]) {
        const r = K.act(b, action)
        assert.equal(r.ok, false)
        assert.ok(/^[A-ZÄÖÜ].*\.$/.test(r.error), JSON.stringify(action) + ": " + r.error)
    }
    assert.match(K.act(but(b, c => { c.turn = "gegner" }), WAIT).error, /Reihe/)
    assert.match(K.act(but(b, c => { c.result = "sieg"; c.turn = "ende" }), WAIT).error, /vorbei/)
})
test("Flucht nur vom unteren Rand, nie vor Bossen, und niemand gilt als besiegt", () => {
    const { d, b } = lab({ at: { x: 4, y: 8 } })
    assert.equal(K.fleeView(b).ap, COST.flee)
    const r = K.act(b, { type: "flucht" })
    assert.equal(r.battle.result, "flucht")
    assert.notEqual(K.fleeView(lab({ at: { x: 4, y: 7 } }).b).reason, "")
    assert.notEqual(K.fleeView(lab({ at: { x: 4, y: 8 }, foes: [{ id: "b_zahn", x: 4, y: 2 }] }).b).reason, "")
    d.battle = copy(r.battle)
    const end = K.finishBattle(d, [])
    assert.deepEqual([end.result, end.kills[0].how, d.battle], ["flucht", "entkommen", null])
})
test("Geduckt hinter Deckung trifft man dich schlechter", () => {
    const b = lab({ objects: [["kiste", 4, 6]], foes: [{ id: "rostschuetzin", x: 4, y: 2, status: { fessel: 5 } }] }).b, chance = c => K.unitView(c, 2).intent.chance
    more(chance(but(b, c => { c.objects = [] })) || 60, chance(b) - 1)
    more(chance(b), chance(K.act(b, { type: "deckung" }).battle))
})

// ---- Abilities

const SKILLS = {
    gezielt() { const b = lab({ talents: knows("gezielt"), foes: [rag(4, 4, { ausw: 40 })] }).b, t = K.abilityOptions(b, "gezielt").targets[0]; more(t.chance, entry(b).chance + 15); more(t.min, entry(b).min); assert.equal(K.act(b, skill("gezielt", { uid: 2 })).battle.kit.abilities[0].wait, ABILITY.gezielt.wait) },
    dauerfeuer() { const b = lab({ talents: knows("dauerfeuer"), ap: 20 }).b, r = K.act(b, skill("dauerfeuer", { uid: 2 })).battle; assert.equal(b.kit.weapons.prim.rounds - r.kit.weapons.prim.rounds, 2 * b.kit.weapons.prim.stats.use) },
    bereit() {
        const b = lab({ talents: knows("bereit"), foes: [rag(4, 1, { id: "aschhund" })] }).b, r = turn(K.act(b, skill("bereit")).battle)
        assert.equal(of(r.items, "bereit").length, 1)
        assert.ok(of(r.items, "angriff").some(one => one.by === 1))
    },
    wuchtschlag() {
        const b = lab({ talents: knows("wuchtschlag"), weapon: { base: "n_machete" }, slot: "nah", ap: 20, foes: [rag(4, 6)] }).b, wall = but(b, c => { c.objects = [{ id: 1, kind: "mauer", x: 4, y: 5, hp: 0 }] })
        assert.ok(many(b, skill("wuchtschlag", { uid: 2 }), 30).runs.filter(landed).every(r => foe(r.battle, 2).y === 5))
        assert.ok(many(wall, skill("wuchtschlag", { uid: 2 }), 30).runs.filter(landed).every(r => foe(r.battle, 2).status.schock > 0))
    },
    rundum() { const b = lab({ talents: knows("rundum"), weapon: { base: "n_machete" }, slot: "nah", ap: 20, foes: [rag(4, 6), rag(3, 6), rag(5, 8)] }).b; assert.deepEqual(of(K.act(b, skill("rundum")).items, "angriff").map(one => one.to[0]).sort(), [2, 3, 4]) },
    ansturm() { const b = lab({ talents: knows("ansturm"), weapon: { base: "n_machete" }, slot: "nah", ap: 20, foes: [rag(4, 3)] }).b, r = K.act(b, skill("ansturm", { uid: 2 })); assert.equal(Math.max(Math.abs(r.battle.units[0].x - 4), Math.abs(r.battle.units[0].y - 3)), 1); assert.equal(of(r.items, "angriff").length, 1) },
    zaehne() { const b = lab({ talents: knows("zaehne"), hp: 0.5, status: { blut: 5 } }).b, r = K.act(b, skill("zaehne")).battle.units[0]; near(r.hp - b.units[0].hp, r.hpMax * ABILITY.zaehne.heal, 1); assert.equal(r.status.eisen, ABILITY.zaehne.turns); assert.equal(r.status.blut, undefined) },
    faehrte() { const b = lab({ talents: knows("faehrte") }).b; assert.equal(foe(K.act(b, skill("faehrte", { uid: 2 })).battle, 2).status.mark, ABILITY.faehrte.turns) },
    geschuetz() {
        const b = lab({ talents: knows("geschuetz"), foes: [rag(4, 3)] }).b, r = K.act(b, skill("geschuetz", { x: 5, y: 6 })).battle, gun = r.units.find(u => u.kind === "geschuetz")
        assert.deepEqual([gun.side, gun.x, gun.y], [0, 5, 6])
        assert.ok(of(turn(r).items, "angriff").some(one => one.by === gun.uid))
        let now = r, n = 0
        // The character stays healthy, otherwise the fight ends before the turret does and no further round runs
        while (now.units.some(u => u.kind === "geschuetz") && n++ < 12) { now = turn(but(now, (c, h) => { h.hp = h.hpMax })).battle; assert.ok(!now.over) }
        assert.ok(n <= DEVICE.turret.turns)
    },
    mine() {
        const b = lab({ talents: knows("mine"), foes: [rag(4, 3, { id: "kehrdrohne" })], ap: 20 }).b, r = K.act(b, skill("mine", { x: 4, y: 5 })).battle
        assert.ok(r.zones.some(z => z.kind === "mine"))
        const walls = but(r, c => { c.objects = [3, 5].map((x, i) => ({ id: i + 1, kind: "mauer", x, y: 5, hp: 0 })).concat([0, 1, 2, 6, 7, 8].map((x, i) => ({ id: i + 9, kind: "mauer", x, y: 5, hp: 0 }))) })
        const t = turn(walls)
        assert.equal(of(t.items, "explosion").length, 1)
        assert.ok(foe(t.battle, 2).hp < BIG && !t.battle.zones.some(z => z.kind === "mine"))
    },
    stoerimpuls() { const b = lab({ talents: knows("stoerimpuls"), foes: [rag(4, 4, { id: "kehrdrohne" })] }).b; assert.equal(many(b, skill("stoerimpuls", { x: 4, y: 4 }), 20).rate(r => foe(r.battle, 2).status.schock > 0), 1) },
    ueberladen() {
        const b = lab({ talents: knows("ueberladen"), ap: 20 }).b, r = K.act(b, skill("ueberladen")).battle
        near(entry(r).max / entry(b).max, ABILITY.ueberladen.dmg, 0.03)
        assert.equal(entry(K.act(r, HIT_ME).battle).max, entry(b).max)
        assert.equal(K.act(r, HIT_ME).battle.kit.weapons.prim.extra, 1)
    },
    notverband() { const b = lab({ talents: knows("notverband"), hp: 0.4, status: { blut: 5, gift: 5 } }).b, v = K.abilityOptions(b, "notverband"), r = K.act(b, skill("notverband")).battle.units[0]; assert.equal(r.hp - b.units[0].hp, v.targets[0].heal); assert.deepEqual(r.status, {}) },
    stimulans() { const b = lab({ talents: knows("stimulans"), foes: [rag(4, 0)] }).b, r = K.act(b, skill("stimulans")).battle; assert.equal(r.units[0].ap - b.units[0].ap, ABILITY.stimulans.gain); assert.equal(turn(r).battle.units[0].ap, b.units[0].apMax - ABILITY.stimulans.debt) },
    bestechen() {
        const { d, b } = lab({ talents: knows("bestechen") }), cost = K.bribeCost(b, foe(b, 2)), r = K.act(b, skill("bestechen", { uid: 2 })), beast = lab({ talents: knows("bestechen"), foes: [rag(4, 4, { id: "aschhund" })] }).b, money = d.goods.money
        assert.equal(r.battle.result, "sieg")
        assert.equal(r.battle.kit.paid, cost)
        d.battle = copy(r.battle)
        assert.equal(K.finishBattle(d, []).kills[0].how, "bestochen")
        assert.equal(money - d.goods.money, cost)
        assert.equal(K.act(beast, skill("bestechen", { uid: 2 })).ok, false)
        assert.match(K.act(lab({ talents: knows("bestechen"), money: 0 }).b, skill("bestechen", { uid: 2 })).error, /kostet/)
    },
    anheuern() { const b = lab({ talents: knows("anheuern"), foes: [rag(4, 4)] }).b, r = K.act(b, skill("anheuern")).battle, man = r.units.find(u => u.kind === "soeldner"); assert.equal(man.side, 0); assert.ok(of(turn(r).items, "angriff").some(one => one.by === man.uid)); assert.equal(b.kit.money - r.kit.money, K.hireCost(b)) },
    verschwinden() {
        const b = lab({ talents: knows("verschwinden"), foes: [rag(4, 1)] }).b, r = K.act(b, skill("verschwinden")).battle
        assert.equal(r.units[0].hidden, true)
        more(entry(r).crit, entry(b).crit + HIT.hiddenCrit - 1)
        assert.match(K.act(lab({ talents: knows("verschwinden"), foes: [rag(4, 6)] }).b, skill("verschwinden")).error, /Neben dir/)
    },
    rauchwand() { const b = lab({ talents: knows("rauchwand"), foes: [rag(4, 4)] }).b, r = K.act(b, skill("rauchwand", { x: 4, y: 5 })).battle; assert.equal(r.zones.filter(z => z.kind === "rauch").length, 9); near(entry(b).chance - entry(r).chance, HIT.smoke, 3) },
    kehlschnitt() {
        const b = lab({ talents: knows("kehlschnitt"), weapon: { base: "n_messer" }, slot: "nah", hidden: true, foes: [rag(4, 6, { hp: 5 }), rag(8, 0)] }).b, r = K.act(b, skill("kehlschnitt", { uid: 2 })).battle
        assert.equal(foe(r, 2), null)
        assert.equal(r.units[0].hidden, true)
        assert.match(K.act(but(b, (c, h) => { h.hidden = false }), skill("kehlschnitt", { uid: 2 })).error, /Verborgenen/)
    },
    werfer() { const b = lab({ weapon: { base: "g_wacht", mod: "werfer" }, lv: 21, foes: [rag(4, 4), rag(5, 4)] }).b, r = K.act(b, skill("werfer", { x: 4, y: 4 })).battle; assert.ok(foe(r, 2).hp < BIG && foe(r, 3).hp < BIG); assert.equal(r.kit.abilities.find(a => a.id === "werfer").uses, 0) }
}
test("Fähigkeiten: Liste vollständig", () => assert.deepEqual(Object.keys(SKILLS).sort(), ABILITIES.map(one => one.id).sort()))
for (const id of Object.keys(SKILLS)) test("Fähigkeit: " + id, SKILLS[id])

// ---- Consumables from the belt

const HERO = b => b.units[0]
const use = (id, more, spot) => { const b = lab(Object.assign({ belt: [id] }, more)).b, r = K.act(b, Object.assign({ type: "mittel", at: 0 }, spot)); assert.ok(r.ok, id + ": " + r.error); assert.equal(r.battle.kit.spent[id], 1); assert.equal(r.battle.kit.belt[0].n, 4); return { b, r: r.battle, items: r.items, v: K.useOptions(b, 0) } }
const GOODS = {
    binde() { const t = use("binde", { hp: 0.4, status: { blut: 4 } }); assert.equal(HERO(t.r).hp - HERO(t.b).hp, t.v.targets[0].heal); assert.equal(HERO(t.r).status.blut, undefined) },
    tasche() { const t = use("tasche", { hp: 0.3 }); near((HERO(t.r).hp - HERO(t.b).hp) / HERO(t.b).hpMax, 0.5, 0.08) },
    salbe() { const t = use("salbe", { hp: 0.4, foes: [rag(4, 0, { status: { fessel: 3 } })] }); assert.equal(HERO(t.r).status.regen, 4); more(HERO(turn(t.r).battle).hp, HERO(t.b).hp) },
    jod() { const b = but(lab({ belt: ["jod"], status: { gift: 6 } }).b, c => { c.kit.rad = 50 }), r = K.act(b, { type: "mittel", at: 0 }).battle; assert.equal(r.kit.rad, 20); assert.equal(HERO(r).status.gift, undefined) },
    wachmacher() {
        const t = use("wachmacher"); assert.equal(HERO(t.r).ap, HERO(t.b).ap - t.v.ap + 3)
        // Once per round, otherwise a whole belt could be packed into the first round
        const again = K.useOptions(t.r, 0), next = turn(t.r).battle
        assert.match(again.reason, /in dieser Runde nicht/)
        assert.equal(K.act(t.r, { type: "mittel", at: 0 }).error, again.reason)
        assert.equal(K.useOptions(next, 0).reason, "")
    },
    eisen() { const t = use("eisen", { foes: [rag(4, 6, { id: "schreiter" })] }); assert.equal(HERO(t.r).status.eisen, 3) },
    adler() { const t = use("adler", { foes: [rag(4, 4, { ausw: 40 })] }); near(entry(t.r).chance - entry(t.b).chance, HURT.adlerHit, 1); near(entry(t.r).crit - entry(t.b).crit, HURT.adlerCrit, 1) },
    zorn() { const t = use("zorn"); near(entry(t.r).max / entry(t.b).max, HURT.zorn, 0.03); near(K.unitView(t.b, 1).ausw - K.unitView(t.r, 1).ausw, HURT.zornEvade, 1) },
    rauch() { const t = use("rauch", {}, { x: 4, y: 5 }); assert.equal(t.r.zones.filter(z => z.kind === "rauch").length, 9) },
    splitter() { const t = use("splitter", { foes: [rag(4, 4), rag(5, 4)] }, { x: 4, y: 4 }); more(BIG - foe(t.r, 2).hp, BIG - foe(t.r, 3).hp); more(BIG - foe(t.r, 3).hp, 0) },
    brandsatz() { const t = use("brandsatz", { foes: [rag(4, 4)] }, { x: 4, y: 4 }); assert.ok(foe(t.r, 2).status.brand > 0); assert.equal(t.r.zones.filter(z => z.kind === "feuer").length, 9) },
    stoerdose() { const t = use("stoerdose", { foes: [rag(4, 4, { id: "schreiter" }), rag(5, 4)] }, { x: 4, y: 4 }); assert.ok(foe(t.r, 2).status.schock > 0); assert.equal(foe(t.r, 3).status.schock, undefined) },
    koeder() {
        const t = use("koeder", { foes: [rag(4, 4, { id: "aschhund" }), rag(7, 4)] }, { x: 1, y: 4 }), after = turn(t.r)
        assert.equal(foe(t.r, 2).intent.kind, "koeder")
        assert.notEqual(foe(t.r, 3).intent.kind, "koeder")
        assert.ok(!after.items.some(one => one.kind === "angriff" && one.by === 2))
    },
    flick() { const b = but(lab({ belt: ["flick"] }).b, c => { c.kit.weapons.prim.stats.dur = 10 }), r = K.act(b, { type: "mittel", at: 0 }).battle; assert.equal(r.kit.weapons.prim.repair, 25) },
    ration() { assert.match(K.act(lab({ belt: ["ration"], hp: 0.5 }).b, { type: "mittel", at: 0 }).error, /keine Zeit/) }
}
test("Mittel: Liste vollständig", () => assert.deepEqual(Object.keys(GOODS).sort(), USES.map(one => one.id).sort()))
for (const id of Object.keys(GOODS)) test("Mittel: " + id, GOODS[id])

// ---- Status effects

const still = (more) => rag(4, 0, Object.assign({ status: { fessel: 9 } }, more))
const STATES = {
    blut() { fades("blut") }, brand() { fades("brand") }, gift() { fades("gift") },
    schock() { const b = lab({ foes: [still()] }).b, r = turn(but(b, (c, h) => { h.status.schock = 2 })).battle; assert.equal(r.units[0].ap, b.units[0].apMax - SHOCK_AP) },
    frost() { const b = lab().b, step = m => m.x === 4 && m.y === 8; assert.equal(K.moveOptions(but(b, (c, h) => { h.status.frost = 1 })).find(step).ap, 2 * K.moveOptions(b).find(step).ap) },
    fessel() { const b = lab({ status: { fessel: 1 } }).b, m = K.moveOptions(b).find(one => one.x === 4 && one.y === 8); assert.equal(m.ap, COST.step + COST.tear); assert.equal(K.act(b, { type: "zug", x: 4, y: 8 }).battle.units[0].status.fessel, undefined); assert.equal(K.act(but(b, (c, h) => { h.ap = 3 }), { type: "zug", x: 4, y: 8 }).ok, false) },
    blind() { const b = lab({ foes: [rag(4, 4, { ausw: 20 })] }).b; near(entry(b).chance - entry(but(b, (c, h) => { h.status.blind = 1 })).chance, HIT.blind, 1) },
    mark() { const b = lab({ foes: [rag(4, 4, { ausw: 40 })] }).b, m = but(b, (c, h, u) => { u.status.mark = 1 }); near(entry(m).chance - entry(b).chance, HIT.mark, 1); near(entry(m).crit - entry(b).crit, HIT.markCrit, 1) },
    eisen() { const b = lab().b; near(entry(but(b, (c, h, u) => { u.status.eisen = 1 })).max / entry(b).max, HURT.eisen, 0.03) },
    adler() { const b = lab({ foes: [rag(4, 4, { ausw: 40 })] }).b; near(entry(but(b, (c, h) => { h.status.adler = 1 })).chance - entry(b).chance, HURT.adlerHit, 1) },
    zorn() { const b = lab().b; near(entry(but(b, (c, h) => { h.status.zorn = 1 })).max / entry(b).max, HURT.zorn, 0.03) },
    regen() { const b = lab({ hp: 0.4, foes: [still()] }).b, r = turn(but(b, (c, h) => { h.status.regen = 2 })).battle; more(r.units[0].hp, b.units[0].hp); assert.equal(r.units[0].status.regen, 1) },
    verborgen() { const b = lab({ hidden: true, foes: [rag(4, 0)] }).b; assert.equal(K.unitView(b, 2).intent.kind, "suchen"); assert.ok(!turn(b, 3).items.some(one => one.kind === "angriff" && one.by === 2 && !of(turn(b, 3).items, "entdeckt").length)) },
    koeder() { const b = lab({ foes: [rag(4, 4, { id: "aschhund", status: { koeder: 1 } })] }).b, r = turn(b); assert.ok(!r.items.some(one => one.kind === "angriff")); assert.equal(foe(r.battle, 2).status.koeder, undefined) }
}
function fades(id) {
    const b = but(lab({ lv: 20, foes: [still()] }).b, (c, h) => { h.status[id] = 20 }), one = turn(b).battle, two = turn(one).battle
    assert.equal(b.units[0].hp - one.units[0].hp, 20)
    more(20, one.units[0].status[id] || 0)
    more(one.units[0].hp, two.units[0].hp - 0.5)
    // Also for enemies, and never more than the permitted share
    const c = copy(lab({ foes: [{ id: "borkenkeiler", x: 4, y: 1 }] }).b), u = c.units[1]
    c.kit.stats = {}
    for (let i = 0; i < 40; i++) afflict(c, u, id, 9999, null)
    assert.ok(u.status[id] <= u.hpMax * 0.16 + 1)
    const hp = u.hp
    more(hp, (foe(turn(freeze(c)).battle, 2) || { hp: 0 }).hp)
}
test("Zustände: Liste vollständig", () => assert.deepEqual(Object.keys(STATES).sort(), STATUS.map(one => one.id).sort()))
for (const id of Object.keys(STATES)) test("Zustand: " + id, STATES[id])

// ---- Tiles and obstacles

const AREAS = {
    feuer() { hurts("feuer", ZONE.feuer); assert.ok(K.act(lab({ zones: [["feuer", 4, 8]] }).b, { type: "zug", x: 4, y: 8 }).battle.units[0].status.brand > 0) },
    gift() { hurts("gift", ZONE.gift) },
    strahlung() { hurts("strahlung", ZONE.strahlung); more(K.act(lab({ zones: [["strahlung", 4, 8]] }).b, { type: "zug", x: 4, y: 8 }).battle.kit.rad, 0) },
    rauch() { const b = lab({ foes: [rag(4, 4, { ausw: 20 })] }).b; near(entry(b).chance - entry(but(b, c => { c.zones = [{ kind: "rauch", x: 4, y: 5, left: 2 }] })).chance, HIT.smoke, 1) },
    schlamm() { const b = lab({ zones: [["schlamm", 4, 8]], status: { brand: 9 } }).b; assert.equal(K.moveOptions(b).find(m => m.x === 4 && m.y === 8).ap, COST.rough); assert.equal(K.act(b, { type: "zug", x: 4, y: 8 }).battle.units[0].status.brand, undefined) },
    busch() { const b = lab({ foes: [rag(4, 4, { ausw: 20 })] }).b, green = but(b, c => { c.zones = [{ kind: "busch", x: 4, y: 4, left: -1 }] }); near(entry(b).chance - entry(green).chance, HIT.bush, 1) },
    mine() { SKILLS.mine() }
}
function hurts(kind, part) {
    const b = lab({ zones: [[kind, 4, 8]] }).b, m = K.moveOptions(b).find(one => one.x === 4 && one.y === 8), r = K.act(b, { type: "zug", x: 4, y: 8 }).battle
    assert.equal(m.danger, 1)
    near((b.units[0].hp - r.units[0].hp) / b.units[0].hpMax, part, 0.02)
}
test("Felder: Liste vollständig", () => assert.deepEqual(Object.keys(AREAS).sort(), ZONES.map(one => one.id).sort()))
for (const id of Object.keys(AREAS)) test("Feld: " + id, AREAS[id])
test("Hindernisse: Deckung, Sicht, Weg und Explosion", () => {
    for (const one of OBJECTS) {
        const b = lab({ foes: [rag(4, 3, { ausw: 10 })], objects: [[one.id, 4, 4]], belt: ["splitter"], ap: 30 }).b, e = entry(b), open = entry(but(b, c => { c.objects = [] }))
        assert.ok(!K.moveOptions(b).some(m => m.x === 4 && m.y === 4), one.id)
        if (one.cover === 2) assert.equal(e.reason, "Keine freie Sicht.")
        else near(open.chance - e.chance, one.cover ? HIT.half : 0, 1, one.id)
        const barrel = K.attackOptions(b).find(t => t.uid === -1)
        assert.equal(!!barrel, !!one.blast)
        if (!one.blast) continue
        const boom = many(b, { type: "angriff", uid: -1 }, 30).runs.filter(r => of(r.items, "explosion").length)
        more(boom.length, 20)
        for (const r of boom) { assert.equal(r.battle.objects.length, 0); const h = of(r.items, "explosion")[0].hits[0], p = barrel.hits[0]; assert.ok(h.uid === 2 && h.dmg >= p.min && h.dmg <= p.max) }
        // Chain reaction
        const chain = but(b, c => { c.objects.push({ id: 2, kind: one.id, x: 5, y: 4, hp: 10 }) })
        assert.ok(many(chain, { type: "angriff", uid: -1 }, 30).runs.filter(r => of(r.items, "explosion").length).every(r => of(r.items, "explosion").length === 2))
    }
    const box = lab({ objects: [["kiste", 4, 5]], belt: ["splitter"], lv: 30, foes: [rag(4, 3)] }).b
    assert.equal(K.act(but(box, c => { c.objects[0].hp = 5 }), { type: "mittel", at: 0, x: 4, y: 4 }).battle.objects.length, 0)
})
test("Karten sind verbunden, mit mindestens sechs Deckungen, und niemand steht im Hindernis", () => {
    for (const ground of Object.keys(GROUNDS)) for (let i = 0; i < 12; i++) {
        const d = { rng: seedOf(i * 13 + ground.length), nextId: 1 }
        makeFighter(d, "gewehr", 5)
        assert.equal(K.startBattle(d, { enemies: [{ id: "aschhund", lv: 5 }, { id: "rostschuetzin", lv: 5 }, { id: "fernblick", lv: 5 }], ground, region: "rosthain" }, []), undefined)
        const b = d.battle, g = gridOf(b), r = reach(g, b.units[0], { ap: 90, through: true, light: true })
        for (let c = 0; c < 81; c++) if (!g.solid[c]) assert.ok(r.cost[c] < 99, ground + ": Feld " + c + " abgeschnitten")
        more(b.objects.filter(o => coverOf(g, { x: o.x, y: o.y + 1 }, { x: o.x, y: o.y - 3 }) > 0).length, 5, ground)
        for (const u of b.units) assert.equal(g.solid[u.y * 9 + u.x], 0)
        assert.equal(sight(g, b.units[0], b.units[1]), sight(g, b.units[1], b.units[0]))
    }
})

// ---- Objectives

test("Ziel «alle»: Sieg, wenn niemand mehr steht", () => {
    const { d, b } = lab({ foes: [rag(4, 5, { hp: 1 })] }), r = many(b, HIT_ME, 20).runs.find(landed)
    assert.equal(r.battle.result, "sieg")
    d.battle = copy(r.battle)
    const end = K.finishBattle(d, [])
    assert.deepEqual([end.result, end.kills.length, end.kills[0].how, end.kills[0].by], ["sieg", 1, "besiegt", "held"])
})
test("Ziel «halten»: Verstärkung kommt, nach der letzten Runde ist es gewonnen", () => {
    const b = lab({ goal: { kind: "halten", rounds: 4 }, foes: [still()] }).b
    let now = b, rounds = 0
    assert.match(K.goalView(b).text, /Halte noch 4 Runden/)
    more(b.wait.length, 0)
    while (!now.result && rounds++ < 10) now = turn(but(now, (c, h) => { h.hp = h.hpMax })).battle
    assert.equal(now.result, "sieg")
    assert.equal(rounds, 4)
    assert.ok(now.fallen.every(f => f.how === "geflohen"))
})
// Escort: a wagon on (4, 5), raiders next to it. The test rig's map is empty, so the wagon is placed here by hand
const escort = (foes, more) => but(lab(Object.assign({ goal: { kind: "halten", rounds: 4, ward: "wagen" }, objects: [["wrack", 4, 5]], foes }, more)).b, c => { Object.assign(c.goal.ward, { x: 4, y: 5, left: 3, of: 3 }) })
test("Geleit: Der Wagen steht von Beginn an auf dem Feld, überlebt Treffer und zeigt sich mit Namen", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const b = lab({ goal: { kind: "halten", rounds: 5, ward: "saenfte" }, seed, raw: true, foes: [{ id: "pluenderer" }, { id: "pluenderer" }, { id: "rostschuetzin" }] }).b, ward = b.goal.ward, view = K.battleView(b)
        assert.equal(b.objects.filter(o => o.x === ward.x && o.y === ward.y).length, 1)
        assert.ok(ward.left === ward.of && ward.of >= 4)
        assert.equal(view.objects.find(o => o.x === ward.x && o.y === ward.y).name, "Sänfte")
        assert.deepEqual(view.goal.ward, { x: ward.x, y: ward.y, name: "Sänfte", left: ward.of, of: ward.of })
        assert.equal(K.checkBattle(b), "")
        clean(view.goal)
    }
})
test("Geleit: Plünderer wollen zum Wagen, sagen es an und nehmen ihn aus. Wer neben ihnen steht, lenkt sie ab", () => {
    const b = escort([rag(3, 4), still({ x: 4, y: 3 })], { at: { x: 8, y: 8 } }), thieves = b.units.filter(u => u.intent && /Wagen/.test(u.intent.text))
    assert.equal(thieves.length, 1, "Jeder zweite Gegner plündert und sagt es vorher an")
    let now = turn(b).battle
    assert.ok(now.goal.ward.left < 3, "Allein gelassen verliert der Wagen etwas")
    assert.match(K.goalView(now).text, /Wagen \d von 3 heil/)
    assert.ok(now.units.some(u => u.intent && u.intent.loot && /Wagen/.test(u.intent.text)))
    let rounds = 0, items = []
    while (!now.result && rounds++ < 6) { const r = turn(but(now, (c, h) => { h.hp = h.hpMax; c.goal.rounds = 20 })); now = r.battle; items = items.concat(r.items) }
    assert.equal(now.result, "flucht", "Ist der Wagen leer, ist das Geleit vorbei")
    assert.ok(now.fallen.every(f => f.how === "entkommen"))
    assert.ok(of(items, "objekt").some(one => /Heil: 0 von 3/.test(one.text)))
    // Same situation, but the character stands next to both: the wagon stays unharmed
    const guard = turn(escort([rag(3, 6)], { at: { x: 4, y: 6 } })).battle
    assert.equal(guard.goal.ward.left, 3)
    // The battlefield shows raiders their own symbol: the view must pass the intent on
    assert.deepEqual(K.battleView(b).units.filter(u => u.intent.loot).map(u => u.uid), thieves.map(u => u.uid))
})
test("Ziel «boss»: Fällt der Boss, gehen die übrigen", () => {
    const b = but(lab({ foes: [rag(4, 5, { id: "b_zahn", hp: 1 }), rag(7, 2)] }).b, (c, h, u) => { u.mem.phase = 2 }), r = many(b, HIT_ME, 30).runs.find(landed).battle
    assert.equal(b.goal.kind, "boss")
    assert.equal(r.result, "sieg")
    assert.deepEqual(r.fallen.map(f => f.how), ["besiegt", "geflohen"])
})
test("Mehr Gegner, als auf das Feld passen, kommen nach", () => {
    const d = { rng: 5, nextId: 1 }
    makeFighter(d, "gewehr", 5)
    K.startBattle(d, { enemies: Array.from({ length: 11 }, () => ({ id: "aschhund", lv: 1 })), region: "rosthain", ground: "wald" }, [])
    assert.equal(d.battle.units.length - 1 + d.battle.wait.length, 11)
})
test("Hinterhalt kostet Aktionspunkte, Überraschung schenkt das Versteck", () => {
    const bad = lab({ ambush: "gegner", raw: true }).b, good = lab({ ambush: "held", raw: true }).b
    assert.equal(good.units[0].hidden, true)
    more(good.units[0].ap, bad.units[0].ap)
})

// ---- Conclusion

test("Abschluss überträgt Leben, Munition, Verschleiss, Gürtel und nichts doppelt", () => {
    const { d, b } = lab({ belt: ["binde", null, null, null], hp: 0.5, ap: 30, foes: [rag(4, 5, { hp: 1 })] })
    d.trip.goods.ammo = { lang: 1 }
    let now = K.act(b, { type: "mittel", at: 0 }).battle
    while (!now.result) now = K.act(now, HIT_ME).ok ? K.act(now, HIT_ME).battle : turn(now).battle
    const dur = d.hero.equip.prim.dur, shots = b.kit.weapons.prim.rounds - now.kit.weapons.prim.rounds, total = d.goods.ammo.lang
    d.battle = copy(now)
    const end = K.finishBattle(d, [])
    assert.equal(d.hero.hp, now.units[0].hp)
    assert.equal(d.hero.belt[0].n, 4)
    assert.deepEqual(end.uses, { binde: 1 })
    assert.equal(d.hero.equip.prim.rounds, now.kit.weapons.prim.rounds)
    more(dur, d.hero.equip.prim.dur)
    // The supplies carried along are used first
    assert.equal(end.ammo.lang + shots >= 0 && d.goods.ammo.lang <= total, true)
    assert.equal(K.finishBattle(d, []), null)
})
test("Kein Kampf ohne Gegner oder ohne Leben", () => {
    const d = { rng: 5, nextId: 1 }
    makeFighter(d, "gewehr", 1)
    assert.match(K.startBattle(d, { enemies: [] }, []), /niemand/)
    assert.match(K.startBattle(d, { enemies: [{ id: "toString" }] }, []), /niemand/)
    d.hero.hp = 0
    assert.match(K.startBattle(d, { enemies: [{ id: "aschhund" }] }, []), /\.$/)
})

// The overview calculates belt and abilities in abbreviated form but must say the same as the full view
function brief(b) {
    const v = K.battleView(b)
    for (const one of v.belt) { const full = K.useOptions(b, one.at); assert.deepEqual([one.id, one.ap, one.reason], [full.id, full.ap, full.reason]) }
    for (const one of v.abilities) { const full = K.abilityOptions(b, one.id); assert.deepEqual([one.ap, one.wait, one.uses, one.reason], [full.ap, full.wait, full.uses, full.reason || (full.aim === "gegner" && full.targets.length && full.targets.every(t => t.reason) ? full.targets[0].reason : "")]) }
}

// ---- Whole fights: frozen, repeatable, clean texts, every state valid

test("Kämpfe sind wiederholbar, verändern nichts und liefern saubere Ansichten", () => {
    let steps = 0
    for (let i = 0; i < 8; i++) {
        const style = Object.keys(STYLES)[i % 4], level = [1, 8, 16, 24, 32, 40, 12, 28][i], d = { rng: seedOf(i + 40), nextId: 1 }
        makeFighter(d, style, level)
        K.startBattle(d, makeWish(d, level, ["normal", "elite", "boss", "schwer"][i % 4]), [])
        let b = freeze(d.battle)
        for (let n = 0; !b.result && n < 900; n++) {
            const deed = b.turn === "held" ? choose(b, style) : null, step = () => deed ? K.act(b, deed) : K.enemyStep(b), r = step()
            if (n % 5 === 0) { assert.deepEqual(step(), r); clean(K.battleView(b)); brief(b); for (const u of b.units) clean(K.unitView(b, u.uid)); clean(K.attackOptions(b)) }
            clean(r.items)
            assert.equal(K.checkBattle(JSON.parse(JSON.stringify(r.battle))), "")
            b = freeze(r.battle); steps++
        }
        assert.ok(b.result, "Kampf " + i + " endet nicht")
    }
    more(steps, 100)
})
test("Nach langer Zeit greift der Ton, und jeder Kampf endet von selbst", () => {
    let b = lab({ foes: [still({ id: "wachgeschuetz" })], objects: [["mauer", 4, 6], ["mauer", 3, 6], ["mauer", 5, 6]] }).b, n = 0
    const items = []
    while (!b.result && n++ < 60) { const r = turn(b); items.push(...r.items); b = r.battle }
    assert.equal(b.result, "niederlage")
    assert.ok(b.round < 60)
    assert.deepEqual(of(items, "ton").map(one => one.round), [RAGE.warn, RAGE.from])
})

// ---- Saved fights

test("checkBattle lehnt Kaputtes mit einem Grund ab und wirft nie", () => {
    const d = { rng: 77, nextId: 1 }
    makeFighter(d, "technik", 20)
    const good = [], keep = b => { if (good.length < 40) good.push(copy(b)) }
    fight(d, makeWish(d, 20, "boss"), "technik", keep)
    for (const b of good) assert.equal(K.checkBattle(b), "")
    for (const bad of [null, undefined, 7, "kampf", [], {}, { units: [] }, { units: null, kit: {} }]) assert.notEqual(K.checkBattle(bad), "")
    const wrong = [c => { c.units[0].hp = 0 }, c => { c.units[1].x = 12 }, c => { c.units[1].kind = "toString" }, c => { c.units[1].x = c.units[0].x; c.units[1].y = c.units[0].y }, c => { c.turn = "nie" }, c => { delete c.kit.weapons }, c => { c.kit.weapons.prim.stats.shots = 1e9 }, c => { c.kit.ammo.kurz = null; c.kit.ammo.zelle = -4 },
        c => { c.objects[0].kind = "constructor" }, c => { c.units[0].status.schlaf = 3 }, c => { c.units[1].hp = NaN }, c => { c.rng = "5" }, c => { c.kit.belt = [{ id: "__proto__", n: 1 }] }, c => { c.units[1].intent = { kind: "gross", text: "x", skill: "nichts", cells: [] } }, c => { c.kit.abilities = [{ id: "valueOf", wait: 0, uses: 1 }] }, c => { c.wait = [{ id: "nie" }] }, c => { c.ground = "mond" }]
    for (const change of wrong) { const c = copy(good[3]); change(c); assert.notEqual(K.checkBattle(c), "", change.toString()) }
    // Randomly damaged: either rejected or playable afterwards
    const junk = [null, undefined, -1, 1e12, NaN, "x", [], {}, true, 0.5, "constructor"]
    let refused = 0, played = 0
    for (let i = 0; i < 900; i++) {
        const c = copy(good[i % good.length]), s = { rng: seedOf(i) }, rnd = n => { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return s.rng % n }
        let at = c
        for (let depth = 0; depth < 7; depth++) {
            const keys = Object.keys(at), key = keys[rnd(keys.length)]
            if (!keys.length) break
            if (at[key] && typeof at[key] === "object" && rnd(6)) { at = at[key]; continue }
            if (rnd(4)) at[key] = junk[rnd(junk.length)]; else delete at[key]
            break
        }
        const why = K.checkBattle(c)
        assert.equal(typeof why, "string")
        if (why) { refused++; continue }
        played++
        let b = c
        for (let n = 0; n < 6 && !b.result; n++) b = b.turn === "held" ? K.act(b, WAIT).battle : K.enemyStep(b).battle
    }
    more(refused, 300); more(played, 50)
})
