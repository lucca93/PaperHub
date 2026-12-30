// WASTELAND, combat: every special feature of weapons, modules, legendaries, unique items, sets and talents has a measurable effect in combat.
// The tables must be complete. If something is added to balance/gegenstand.mjs, balance/kampf.mjs or data/talente.mjs, the check fails until a measurement is listed here.
// Run: node --test tests/rules/oedland-kampf-wirkung.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as K from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { brokenBattle } from "../../modules/ch.paperhub.oedland/rules/kampfpruefung.mjs"
import { LEGEND, MOD_FX, TRAIT, UNIQUE } from "../../modules/ch.paperhub.oedland/rules/balance/gegenstand.mjs"
import { ABILITY, COST, SET_FX } from "../../modules/ch.paperhub.oedland/rules/balance/kampf.mjs"
import { RULES, TALENTS } from "../../modules/ch.paperhub.oedland/rules/data/talente.mjs"
import { UNIQUES as LIST } from "../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { but, lab, many, turn } from "../../tools/oedland/kampflabor.mjs"

const HIT_ME = { type: "angriff", uid: 2 }, WAIT = { type: "ende" }, BIG = 1e6
const rag = (x, y, more) => Object.assign({ id: "pluenderer", x, y, hp: BIG, ausw: 0 }, more)          // withstands everything
const foe = (b, uid) => b.units.find(u => u.uid === uid) || null
const of = (items, kind) => items.filter(one => one.kind === kind)
const landed = r => of(r.items, "angriff").some(one => one.by === 1 && one.hits > 0)
const entry = (b, uid) => K.attackOptions(b).find(t => t.uid === (uid || 2))
const hits = (b, n, action) => many(b, action || HIT_ME, n || 60).runs.filter(landed)
const share = (list, test) => list.filter(test).length / list.length
const dist = (b, uid) => Math.max(Math.abs(foe(b, uid || 2).x - b.units[0].x), Math.abs(foe(b, uid || 2).y - b.units[0].y))
const talents = rule => { const t = TALENTS.find(one => one.rule === rule); return { [t.id]: t.ranks } }
const knows = id => { const t = TALENTS.find(one => one.grants === id); return { [t.id]: 1 } }
const near = (a, b, gap, what) => assert.ok(Math.abs(a - b) <= gap, `${what || ""} ${a} statt ${b} (±${gap})`)
const more = (a, b, what) => assert.ok(a > b, `${what || ""} ${a} sollte über ${b} liegen`)
const without = (b, key) => but(b, c => { c.kit.weapons.prim.stats[key] = key === "fx" ? [] : null })
const close = { at: { x: 4, y: 7 }, slot: "nah" }

function complete(table, list, outside) {
    assert.deepEqual(Object.keys(table).sort(), Object.keys(list).filter(id => !outside.includes(id)).sort())
}
function each(title, table) { for (const id of Object.keys(table)) test(`${title}: ${id}`, table[id]) }

// ---- Special features of the weapons

const TRAITS = {
    flink() {
        const b = lab({ weapon: { base: "p_wespe" }, blade: "n_messer", hand: "nah" }).b, slow = lab({ weapon: { base: "p_kurz" }, blade: "n_messer", hand: "nah" }).b
        assert.equal(K.swapView(b, "prim").ap, 0)
        assert.equal(K.swapView(slow, "prim").ap, COST.swap)
        assert.equal(K.act(b, { type: "wechsel", to: "prim" }).battle.units[0].ap, b.units[0].ap)
    },
    stoss() {
        const b = lab({ weapon: { base: "p_hammer" }, foes: [rag(4, 5)] }).b
        assert.ok(hits(b).every(r => dist(r.battle) === 3))
        assert.ok(hits(without(b, "trait")).every(r => dist(r.battle) === 2))
    },
    geduld() {
        const b = lab({ weapon: { base: "g_nadel" }, lv: 20, foes: [rag(4, 1, { ausw: 60 })] }).b, gone = but(b, c => { c.moved = 1 })
        near(entry(b).chance - entry(gone).chance, TRAIT.geduld.acc, 1)
        near(entry(b).max / entry(gone).max, 1 + TRAIT.geduld.dmg / 100, 0.02)
    },
    faecher() {
        const b = lab({ weapon: { base: "f_besen" }, lv: 12, foes: [rag(4, 5), rag(3, 5), rag(5, 5), rag(6, 5)] }).b
        for (const r of hits(b, 30)) assert.deepEqual(of(r.items, "nebentreffer").map(one => one.to[0]).sort(), [3, 4])
        assert.ok(hits(without(b, "trait"), 30).every(r => !of(r.items, "nebentreffer").length))
    },
    schwer() {
        const b = lab({ weapon: { base: "a_mahl" }, lv: 24 }).b, step = m => m.x === 4 && m.y === 8
        assert.equal(K.moveOptions(b).find(step).ap, COST.step + TRAIT.schwer.ap)
        assert.equal(K.moveOptions(but(b, c => { c.moved = 1 })).find(step).ap, COST.step)
    },
    durch() {
        const b = lab({ weapon: { base: "e_glimmer" }, foes: [rag(4, 4, { id: "tuersteher" })] }).b
        more(entry(b).expect, entry(but(b, c => { c.kit.weapons.prim.stats.pierce = 0 })).expect * 1.05)
    },
    kette() {
        const b = lab({ weapon: { base: "e_bogen" }, lv: 14, foes: [rag(4, 5), rag(5, 4), rag(8, 0)] }).b
        assert.ok(hits(b, 30).every(r => of(r.items, "nebentreffer").length === 1 && foe(r.battle, 3).hp < BIG && foe(r.battle, 4).hp === BIG))
    },
    brand() { chanceOf("e_brenn", "brand", TRAIT.brand.stats.brand) },
    frost() { chanceOf("e_kalt", "frost", TRAIT.frost.stats.frostc) },
    blut() { chanceOf("i_nagel", "blut", TRAIT.blut.stats.blut) },
    schock() {
        const b = lab(Object.assign({ weapon: { base: "n_strom" }, lv: 17, foes: [rag(4, 6)] }, close)).b, machine = lab(Object.assign({ weapon: { base: "n_strom" }, lv: 17, foes: [rag(4, 6, { id: "kehrdrohne" })] }, close)).b
        near(share(hits(b, 240), r => !!foe(r.battle, 2).status.schock), TRAIT.schock.stats.schockc / 100, 0.1)
        more(entry(machine).max / entry(but(machine, c => { c.kit.weapons.nah.stats.versus.masch = 0 })).max, 1.2)
    },
    ruest() {
        const b = lab(Object.assign({ weapon: { base: "n_brech" }, foes: [rag(4, 6, { id: "schreiter" })] }, close)).b, r = hits(b)[0]
        assert.equal(foe(r.battle, 2).mem.ruest, 1)
        more(entry(but(b, (c, h, u) => { u.mem.ruest = 4 })).expect, entry(b).expect * 1.05)
        assert.equal(foe(hits(but(b, (c, h, u) => { u.mem.ruest = TRAIT.ruest.max }))[0].battle, 2).mem.ruest, TRAIT.ruest.max)
    },
    betaeub() {
        const b = lab(Object.assign({ weapon: { base: "n_vorschlag" }, lv: 13, foes: [rag(4, 6)] }, close)).b
        near(share(hits(b, 240), r => !!foe(r.battle, 2).status.schock), TRAIT.betaeub.chance / 100, 0.1)
        near(entry(b).fx.find(one => one.id === "schock").chance, TRAIT.betaeub.chance, 1)
    },
    leise() {
        const b = lab({ weapon: { base: "i_bolzen" }, hidden: true, foes: [rag(4, 4, { hp: 1 }), rag(7, 1)] }).b
        assert.equal(entry(b).crit, 100)
        assert.ok(entry(without(b, "trait")).crit < 100)
        assert.ok(hits(b, 30).every(r => r.battle.units[0].hidden))
        assert.ok(hits(without(b, "trait"), 30).every(r => !r.battle.units[0].hidden))
    },
    lache() {
        const b = lab({ weapon: { base: "i_flasche" }, foes: [rag(4, 4)] }).b
        assert.ok(hits(b, 30).every(r => r.battle.zones.some(z => z.kind === "feuer" && z.x === 4 && z.y === 4 && z.left === TRAIT.lache.turns)))
    },
    ton() {
        const b = lab({ weapon: { base: "x_reson" }, lv: 22, foes: [rag(4, 4, { ausw: 90 })], objects: [["kiste", 4, 5]] }).b
        assert.equal(entry(b).chance, 100)
        assert.equal(entry(b).crit, 0)
        assert.equal(many(b, HIT_ME, 60).rate(landed), 1)
    },
    fessel() {
        const b = lab({ weapon: { base: "x_faden" }, lv: 20, foes: [rag(4, 3, { id: "aschhund" })] }).b, r = hits(b)[0].battle
        assert.ok(foe(r, 2).status.fessel > 0)
        const after = turn(r).battle
        assert.deepEqual([foe(after, 2).x, foe(after, 2).y], [4, 3])
        assert.notDeepEqual([foe(turn(b).battle, 2).x, foe(turn(b).battle, 2).y], [4, 3])
    },
    sog() {
        const b = lab({ weapon: { base: "x_faust" }, lv: 25, foes: [rag(4, 3)] }).b
        assert.ok(hits(b).every(r => dist(r.battle) === 4 - TRAIT.sog.pull))
    },
    sprung() {
        const b = lab({ weapon: { base: "x_chor" }, lv: 28, foes: [rag(4, 4), rag(5, 3), rag(3, 3)] }).b, alone = lab({ weapon: { base: "x_chor" }, lv: 28, foes: [rag(4, 4)] }).b
        for (const r of many(b, HIT_ME, 20).runs) assert.deepEqual(of(r.items, "angriff").map(one => one.to[0]).sort(), [2, 3, 4])
        assert.equal(entry(b).shots, 1)
        assert.equal(entry(alone).shots, 3)
        for (const r of many(alone, HIT_ME, 20).runs) assert.equal(of(r.items, "angriff").length, 3)
    },
    zeit() {
        const b = lab({ weapon: { base: "x_zeit" }, lv: 31, foes: [rag(4, 4, { hp: 1 }), rag(7, 1)] }).b, ap = entry(b).ap
        assert.ok(hits(b, 30).every(r => r.battle.units[0].ap === b.units[0].ap - ap + TRAIT.zeit.ap))
    }
}
function chanceOf(base, id, percent) {
    const b = lab({ weapon: { base }, lv: 21, foes: [rag(4, 5)] }).b
    near(entry(b).fx.find(one => one.id === id).chance, percent, 3, "Vorschau")
    near(share(hits(b, 300), r => !!foe(r.battle, 2).status[id]), entry(b).fx.find(one => one.id === id).chance / 100, 0.08, "Ausführung")
}
test("Besonderheiten der Waffen: Liste vollständig", () => complete(TRAITS, TRAIT, []))
each("Waffe", TRAITS)

// ---- Modules

const gun = (base, mod, more) => lab(Object.assign({ weapon: { base, mod }, lv: 20, foes: [rag(4, 5), rag(5, 5)] }, more)).b
const strength = (b, id, key) => b.kit.weapons.prim.stats.fx.find(one => one.id === id)[key]
const FX = {
    markiert() {
        const b = gun("g_wacht", "markiert")
        near(share(hits(b, 240), r => foe(r.battle, 2).status.mark > 0), strength(b, "markiert", "chance") / 100, 0.1)
    },
    nachfuehren() {
        const b = gun("a_kolonne", "nachfuehren", { ap: 30, foes: [rag(4, 5, { ausw: 50 })] }), acc = strength(b, "nachfuehren", "acc")
        let now = b
        const seen = [entry(now).chance]
        for (let i = 0; i < 4; i++) { now = K.act(now, HIT_ME).battle; seen.push(entry(now).chance) }
        near(seen[1] - seen[0], acc, 1); near(seen[3] - seen[0], acc * 3, 1.5); assert.equal(seen[4], seen[3])
    },
    schnellerste() {
        const b = gun("p_grenzer", "schnellerste")
        assert.equal(entry(b).ap - entry(K.act(b, HIT_ME).battle).ap, -MOD_FX.schnellerste.ap)
    },
    leise() {
        const b = gun("g_wacht", "leise", { hidden: true, ap: 30 }), first = K.act(b, HIT_ME).battle
        assert.equal(first.units[0].hidden, true)
        assert.equal(K.act(first, HIT_ME).battle.units[0].hidden, false)
        assert.equal(K.act(without(b, "fx"), HIT_ME).battle.units[0].hidden, false)
    },
    gabel() {
        const b = gun("e_brenn", "gabel")
        near(share(hits(b, 240), r => of(r.items, "nebentreffer").length === 1), strength(b, "gabel", "chance") / 100, 0.1)
    },
    dornen() {
        const b = lab({ weapon: { base: "n_machete", mod: "dornen" }, slot: "nah", lv: 12, foes: [rag(4, 6)] }).b, plain = but(b, c => { c.kit.weapons.nah.stats.fx = [] })
        const pain = c => { let n = 0; for (let i = 0; i < 12; i++) n += BIG - foe(turn(c, i).battle, 2).hp; return n }
        more(pain(b), 0); assert.equal(pain(plain), 0)
    },
    aufgelegt() {
        const b = gun("g_wacht", "aufgelegt", { foes: [rag(4, 5, { ausw: 50 })] })
        near(entry(b).chance - entry(but(b, c => { c.moved = 2 })).chance, strength(b, "aufgelegt", "acc"), 1)
    },
    sonnig() {
        const b = but(gun("e_kalt", "sonnig"), c => { c.kit.weapons.prim.rounds = 1 })
        assert.equal(turn(b).battle.kit.weapons.prim.rounds, 1 + MOD_FX.sonnig.cells)
    },
    rueckschlag() {
        const b = gun("e_kalt", "rueckschlag", { foes: [rag(4, 4, { ausw: 90 })] }), missed = many(b, HIT_ME, 60).runs.filter(r => !landed(r))
        more(missed.length, 20)
        assert.ok(missed.every(r => r.battle.units[0].hp < b.units[0].hp))
        assert.ok(hits(b, 60).every(r => r.battle.units[0].hp === b.units[0].hp))
    },
    blenden() {
        const b = gun("p_grenzer", "blenden"), far = gun("p_grenzer", "blenden", { foes: [rag(4, 3)] })
        near(share(hits(b, 240), r => foe(r.battle, 2).status.blind > 0), strength(b, "blenden", "chance") / 100, 0.1)
        assert.equal(share(hits(far, 60), r => foe(r.battle, 2).status.blind > 0), 0)
    },
    bajonett() {
        const b = gun("g_wacht", "bajonett", { foes: [rag(4, 6)] })
        near(entry(b).max / entry(without(b, "fx")).max, 1 + strength(b, "bajonett", "part"), 0.03)
        const off = gun("g_wacht", "bajonett", { foes: [rag(4, 5)] })
        assert.equal(entry(off).max, entry(without(off, "fx")).max)
    },
    stoeren() {
        const b = gun("g_wacht", "stoeren", { foes: [rag(4, 5, { id: "schreiter" })] }), man = gun("g_wacht", "stoeren")
        near(share(hits(b, 240), r => foe(r.battle, 2).status.schock > 0), strength(b, "stoeren", "chance") / 100, 0.1)
        assert.equal(share(hits(man, 60), r => foe(r.battle, 2).status.schock > 0), 0)
    },
    werfer() {
        const b = gun("g_wacht", "werfer", { lv: 21 }), v = K.abilityOptions(b, "werfer"), r = K.act(b, { type: "faehigkeit", id: "werfer", x: 4, y: 4 })
        assert.equal(v.ap, ABILITY.werfer.ap)
        assert.ok(foe(r.battle, 2).hp < BIG && foe(r.battle, 3).hp < BIG)
        assert.notEqual(K.abilityOptions(r.battle, "werfer").reason, "")
        assert.ok(!without(b, "fx").kit.weapons.prim.stats.fx.length)
    },
    echo() {
        const b = gun("e_kalt", "echo", { lv: 27 })
        near(share(hits(b, 300), r => of(r.items, "nebentreffer").some(one => one.to[0] === 2)), strength(b, "echo", "chance") / 100, 0.07)
    }
}
test("Module: Liste vollständig", () => complete(FX, MOD_FX, []))
each("Modul", FX)

// ---- Legendaries. Wandersegen and Goldzahn act on the road and on loot, not in combat.

const leg = (id, more) => lab(Object.assign({ weapon: { base: "g_steppe", leg: id }, foes: [rag(4, 5), rag(5, 5)] }, more)).b
const worn = (base, id, more) => lab(Object.assign({ gear: [{ base, leg: id }] }, more)).b
const bare = b => but(b, c => { c.kit.fx = {} })
const LEGENDS = {
    nachhall() {
        const list = hits(leg("nachhall"), 200), crit = list.filter(r => of(r.items, "angriff")[0].crit)
        more(crit.length, 5)
        assert.ok(crit.every(r => of(r.items, "nebentreffer").length === 1))
        assert.ok(list.filter(r => !crit.includes(r)).every(r => !of(r.items, "nebentreffer").length))
    },
    ernte() {
        const b = but(leg("ernte", { foes: [rag(4, 5, { hp: 1 }), rag(7, 1)] }), c => { c.kit.weapons.prim.rounds = 1 }), mag = b.kit.weapons.prim.stats.mag
        assert.ok(hits(b, 30).every(r => r.battle.kit.weapons.prim.rounds >= Math.ceil(mag * LEGEND.ernte.part) && r.battle.kit.ammo.lang < b.kit.ammo.lang))
    },
    letzte() {
        const b = leg("letzte"), last = but(b, c => { c.kit.weapons.prim.rounds = 1 }), second = but(b, c => { c.kit.weapons.prim.rounds = 2 })
        near(entry(last).max / entry(b).max, 1 + LEGEND.letzte.dmg / 100, 0.03)
        // Also in execution only the really last shot
        const top = c => Math.max(...hits(c, 80).filter(r => !of(r.items, "angriff")[0].crit).map(r => of(r.items, "angriff")[0].dmg))
        assert.ok(top(second) <= entry(second).max)
        more(top(last), entry(second).max)
    },
    erste() {
        const b = leg("erste")
        assert.equal(entry(b).crit, 100)
        assert.ok(entry(but(b, (c, h, u) => { u.hp-- })).crit < 100)
    },
    henker() {
        const b = leg("henker", { foes: [rag(4, 5, { hp: 290000, hpMax: BIG })] }), fit = but(b, (c, h, u) => { u.hp = BIG })
        near(entry(b).max / entry(fit).max, 1 + LEGEND.henker.dmg / 100, 0.03)
    },
    wut() {
        const b = leg("wut"), hurt = but(b, (c, h) => { h.hp = Math.round(h.hpMax * 0.1) })
        near(entry(hurt).max / entry(b).max, 1 + LEGEND.wut.dmg * 0.9 / 100, 0.04)
    },
    feder() {
        const b = leg("feder", { ap: 30 }), crit = hits(b, 200).filter(r => of(r.items, "angriff")[0].crit), ap = entry(b).ap
        more(crit.length, 5)
        assert.ok(crit.every(r => r.battle.units[0].ap === 30 - ap + LEGEND.feder.ap))
        const full = but(b, c => { c.kit.turn.feather = LEGEND.feder.max })
        assert.ok(hits(full, 100).every(r => r.battle.units[0].ap === 30 - ap))
    },
    kettenglied() {
        const b = leg("kettenglied", { foes: [rag(4, 5, { hp: 1 }), rag(5, 5)], ap: 30 }), r = hits(b, 20)[0].battle
        near(entry(r, 3).max / entry(b, 3).max, 1 + LEGEND.kettenglied.dmg / 100, 0.03)
        near(entry(but(b, c => { c.kit.used.chain = 40 }), 3).max / entry(b, 3).max, 1 + LEGEND.kettenglied.dmg * LEGEND.kettenglied.max / 100, 0.03)
    },
    zweithaut() {
        const b = worn("t_leder", "zweithaut", { foes: [{ id: "schreiter", x: 4, y: 6 }] })
        more(hurt(bare(b)), hurt(b) * 1.3)
        const r = firstHit(b)
        assert.equal(r.kit.used.skin, true)
    },
    standfest() {
        const b = worn("t_platten", "standfest", { lv: 20 })
        more(K.unitView(b, 1).guard, K.unitView(but(b, c => { c.moved = 1 }), 1).guard)
        near(K.unitView(but(b, c => { c.moved = 1 }), 1).guard, K.unitView(bare(b), 1).guard, 0)
    },
    phoenix() {
        const { d, b } = lab({ gear: [{ base: "t_leder", leg: "phoenix" }], foes: [{ id: "schreiter", x: 4, y: 6 }], hp: 0.01 })
        let seen = 0
        for (let i = 0; i < 20; i++) {
            const r = turn(b, i)
            if (!of(r.items, "phoenix").length) continue
            seen++
            assert.equal(r.battle.kit.used.phoenix, true)
            assert.equal(of(r.items, "phoenix")[0].heal, Math.round(b.units[0].hpMax * LEGEND.phoenix.hp))
        }
        more(seen, 5)
        assert.ok([0, 1, 2, 3, 4, 5, 6, 7].some(i => turn(bare(b), i).battle.result === "niederlage"))
        // Once per expedition: also applies in the next fight
        d.battle = but(b, c => { c.kit.used.phoenix = true; c.result = "flucht"; c.turn = "ende" })
        K.finishBattle(d, [])
        assert.equal(d.trip.saved.phoenix, true)
        d.hero.hp = 50
        K.startBattle(d, { enemies: [{ id: "aschhund", lv: 10 }], region: "rosthain", ground: "wald" }, [])
        assert.equal(d.battle.kit.used.phoenix, true)
    },
    echo() {
        const b = worn("t_leder", "echo", { foes: [rag(4, 6)] }), pain = c => { let n = 0; for (let i = 0; i < 12; i++) n += BIG - foe(turn(c, i).battle, 2).hp; return n }
        more(pain(b), 0); assert.equal(pain(bare(b)), 0)
    },
    ruhepuls() {
        const b = worn("z_kern", "ruhepuls", { foes: [rag(4, 5)] }), r = K.act(b, WAIT).battle, plain = K.act(bare(b), WAIT).battle
        near(K.unitView(r, 1).ausw - K.unitView(plain, 1).ausw, LEGEND.ruhepuls.ausw * LEGEND.ruhepuls.max, 0.5)
    },
    zweitschlag() {
        const b = worn("z_kern", "zweitschlag", { talents: knows("gezielt"), foes: [rag(4, 5)] }), wait = c => K.act(c, { type: "faehigkeit", id: "gezielt", uid: 2 }).battle.kit.abilities[0].wait
        assert.equal(wait(bare(b)) - wait(b), LEGEND.zweitschlag.wait)
    }
}
// Hit points lost in one round, mean of 24
function hurt(b) { let n = 0; for (let i = 0; i < 24; i++) n += b.units[0].hp - turn(b, i).battle.units[0].hp; return n / 24 }
function firstHit(b) { for (let i = 0; i < 40; i++) { const r = turn(b, i).battle; if (r.kit.hits) return r } throw new Error("kein Treffer") }
test("Legendäres: Liste vollständig", () => complete(LEGENDS, LEGEND, ["wanderer", "goldzahn"]))
each("Legendär", LEGENDS)

// ---- Unique items. The Schlüsselbund (key ring) acts on hiding places, not in combat.

const uq = (id, more) => lab(Object.assign({ weapon: { uq: id }, lv: 20, foes: [rag(4, 5), rag(5, 5)] }, more)).b
const plainUq = (b, slot) => but(b, c => { c.kit.weapons[slot || "prim"].stats.uqfx = null })
const ownUq = (id, more) => lab(Object.assign({ gear: [{ uq: id }], lv: 26 }, more)).b
const UNIQUES = {
    sechste() {
        const b = uq("u_mira", { foes: [rag(4, 5, { ausw: 60 })] }), sixth = but(b, c => { c.kit.used.shots = UNIQUE.sechste.every - 1 })
        assert.deepEqual([entry(sixth).chance, entry(sixth).crit], [100, 100])
        assert.ok(entry(b).chance < 100)
        assert.equal(many(sixth, HIT_ME, 40).rate(r => landed(r) && of(r.items, "angriff")[0].crit), 1)
    },
    heimweh() { near(entry(uq("u_heimweh", { way: 5 })).max / entry(uq("u_heimweh", { way: 0 })).max, 1 + UNIQUE.heimweh.dmg * 5 / 100, 0.03) },
    schaffner() {
        const b = uq("u_fahrplan", { foes: [rag(4, 5)], ap: 30 }), r = hits(b, 30)
        assert.ok(r.every(one => dist(one.battle) === 2 + UNIQUE.schaffner.push))
        const again = hits(but(b, c => { c.kit.turn.schaffner = true }), 30)
        assert.ok(again.every(one => dist(one.battle) === 2))
    },
    salz() { const b = but(uq("u_salz", { slot: "nah", foes: [rag(4, 6)] }), c => { c.kit.weapons.nah.stats.versus.mensch = 0 }); near(entry(but(b, (c, h, u) => { u.status.blut = 5 })).max / entry(b).max, 1 + UNIQUE.salz.dmg / 100, 0.03) },
    // Stun ends with the target's round. So it still applies in the following own round, but not after that
    feierabend() {
        const b = uq("u_schmelz", { slot: "nah", foes: [rag(4, 6)] }), hit = but(b, (c, h, u) => { u.status.schock = 1 }), next = turn(hit).battle, later = turn(next).battle
        assert.ok(entry(b).crit < 100)
        assert.equal(entry(hit).crit, 100)
        assert.ok(!foe(next, 2).status.schock)
        assert.equal(K.attackOptions(but(next, (c, h, u) => { u.x = 4; u.y = 6; h.x = 4; h.y = 7 })).find(t => t.uid === 2).crit, 100)
        assert.ok(K.attackOptions(but(later, (c, h, u) => { u.x = 4; u.y = 6; h.x = 4; h.y = 7 })).find(t => t.uid === 2).crit < 100)
        assert.equal(brokenBattle(next), "")
    },
    choral() {
        const b = uq("u_kantor", { ap: 60 })
        let now = b
        for (let i = 0; i < 2; i++) now = K.act(now, HIT_ME).battle
        near(entry(now).max / entry(b).max, 1 + UNIQUE.choral.dmg * 2 / 100, 0.03)
    },
    befehl() {
        const b = uq("u_rhun", { talents: knows("bereit"), lv: 27, foes: [rag(4, 1, { id: "aschhund" }), rag(3, 1, { id: "aschhund" }), rag(5, 1, { id: "aschhund" })] }), shots = c => of(turn(K.act(c, { type: "faehigkeit", id: "bereit" }).battle).items, "bereit").length
        assert.equal(shots(b), UNIQUE.befehl.shots)
        assert.equal(shots(plainUq(b)), ABILITY.bereit.shots)
    },
    mittag() {
        const b = uq("u_glas", { lv: 30, foes: [rag(4, 3, { status: { brand: 40 } }), rag(5, 3), rag(8, 0)] }), burns = c => of(turn(c).items, "zustand").filter(one => one.status === "brand").map(one => one.to[0])
        assert.deepEqual(burns(b), [3])
        assert.deepEqual(burns(plainUq(b)), [])
    },
    // Final bosses shake off the cold in their round, and after two shots you reload. Even then it still counts for one round
    winter() {
        const b = uq("u_winter", { lv: 33 }), again = c => but(c, (n, h, u) => { u.x = 4; u.y = 4; h.x = 4; h.y = 7 }), cold = but(b, (c, h, u) => { h.hp = h.hpMax = BIG; u.status.frost = 1 }), next = turn(cold).battle
        assert.ok(entry(b).crit < 100)
        assert.equal(entry(cold).crit, 100)
        assert.ok(!foe(next, 2).status.frost)
        assert.equal(entry(again(next)).crit, 100)
        assert.ok(entry(again(turn(next).battle)).crit < 100)
        assert.equal(brokenBattle(next), "")
    },
    schleife() {
        const b = uq("u_null", { lv: 36 }), first = K.act(b, WAIT).battle, second = K.act(first, WAIT).battle
        assert.deepEqual([first.turn, first.units[0].ap, second.turn], ["held", b.units[0].apMax, "gegner"])
        assert.equal(K.act(plainUq(b), WAIT).battle.turn, "gegner")
    },
    naht() {
        const { d, b } = lab({ gear: [{ uq: "u_naht" }], hp: 0.5 })
        d.battle = but(b, c => { c.result = "sieg"; c.turn = "ende" })
        const end = K.finishBattle(d, [])
        near(end.healed / b.units[0].hpMax, UNIQUE.naht.hp, 0.01)
    },
    laden() {
        const b = ownUq("u_gilde", { ap: 6, hp: 0.5, belt: ["binde", "binde"] }), first = K.act(b, { type: "mittel", at: 0 }), second = K.act(first.battle, { type: "mittel", at: 1 })
        assert.equal(K.useOptions(b, 0).ap, 0)
        assert.equal(first.battle.units[0].ap, b.units[0].ap)
        assert.ok(second.battle.units[0].ap < first.battle.units[0].ap)
    },
    grundstein() {
        const b = uq("u_ziegel", { slot: "nah", foes: [rag(4, 6)], ap: 30 })
        assert.ok(hits(b, 20).every(one => one.battle.units[1].status.fessel === UNIQUE.grundstein.turns))
        assert.ok(hits(but(b, c => { c.kit.turn.grundstein = true }), 20).every(one => !one.battle.units[1].status.fessel))
        // The preview announces it as long as it is still to come
        assert.deepEqual([entry(b).fx[0].id, entry(b).fx[0].chance], ["fessel", 100])
        assert.ok(entry(but(b, c => { c.kit.turn.grundstein = true })).fx.every(one => one.id !== "fessel"))
        // Two such items do not interfere with each other: the blow holds fast, the shot afterwards still blinds
        const lamp = uq("u_lampe", { foes: [rag(4, 6)] }), both = but(b, c => { c.kit.weapons.prim = JSON.parse(JSON.stringify(lamp.kit.weapons.prim)) })
        const second = hits(but(hits(both, 5)[0].battle, c => { c.kit.active = "prim"; c.units[0].ap = 30 }), 20)
        assert.ok(second.length > 0 && second.every(one => one.battle.units[1].status.blind === UNIQUE.licht.turns))
    },
    licht() {
        const b = uq("u_lampe", { foes: [rag(4, 5)], ap: 30 })
        assert.ok(hits(b, 20).every(one => one.battle.units[1].status.blind === UNIQUE.licht.turns))
        assert.ok(hits(but(b, c => { c.kit.turn.licht = true }), 20).every(one => !one.battle.units[1].status.blind))
        assert.deepEqual(entry(b).fx.filter(one => one.id === "blind").map(one => one.chance), [100])
        assert.ok(entry(but(b, c => { c.kit.turn.licht = true })).fx.every(one => one.id !== "blind"))
    },
    appell() {
        const b = uq("u_wacht", { foes: [rag(4, 5), rag(5, 5), rag(3, 5)] }), alone = uq("u_wacht", { foes: [rag(4, 5)] })
        near(entry(b).max / entry(alone).max, 1 + UNIQUE.appell.dmg * 2 / 100, 0.04)
    },
    kolonne() { const b = ownUq("u_gelb", { zones: [["strahlung", 4, 7]] }); near(entry(b).max / entry(but(b, c => { c.zones = [] })).max, 1 + UNIQUE.kolonne.dmg / 100, 0.04) },
    uhrwerk() {
        const b = ownUq("u_glocke", { round: UNIQUE.uhrwerk.every - 1, foes: [rag(4, 3)] }), r = turn(b).battle, plain = turn(bare(b)).battle
        assert.equal(r.round, UNIQUE.uhrwerk.every)
        assert.equal(r.units[0].ap - plain.units[0].ap, UNIQUE.uhrwerk.ap)
    },
    tuer() {
        const b = ownUq("u_dornwall", { foes: [{ id: "schreiter", x: 4, y: 6 }] })
        more(hurt(bare(b)), hurt(b) * 1.15)
        assert.deepEqual(firstHit(b).kit.used.door, [2])
    },
    nadelherz() {
        const b = but(ownUq("u_nadel", { lv: 38, foes: [rag(4, 5), rag(5, 5), rag(3, 4)] }), c => { c.kit.used.beat = UNIQUE.nadelherz.every - 1 }), r = hits(b, 20)
        assert.ok(r.every(one => of(one.items, "nebentreffer").length === 2))
        assert.ok(hits(but(b, c => { c.kit.used.beat = 0 }), 20).every(one => !of(one.items, "nebentreffer").length))
    }
}
test("Einzigartiges: Liste vollständig, jede Wirkung nur einmal", () => { complete(UNIQUES, UNIQUE, ["schluessel"]); assert.equal(new Set(LIST.map(one => one.fx)).size, LIST.length) })
each("Einzigartig", UNIQUES)

// ---- Sets: five worn pieces

const suit = (set, more) => lab(Object.assign({ set, lv: 16 }, more)).b
const SETS = {
    windlauf() {
        const b = suit("laeufer"), step = K.moveOptions(b).filter(m => m.path.length <= SET_FX.windlauf)
        assert.ok(b.kit.fx.windlauf && step.length > 10 && step.every(m => m.ap === 0))
        assert.equal(K.freeSteps(b) - K.freeSteps(bare(b)), SET_FX.windlauf)
    },
    abkling() {
        const b = suit("strahlen", { hp: 0.5, zones: [["gift", 4, 7]], foes: [rag(4, 0, { status: { fessel: 3 } })] }), start = b.units[0].hp
        more(turn(b).battle.units[0].hp, start)
        more(start, turn(bare(b)).battle.units[0].hp)
    },
    handgriff() {
        const b = but(suit("mechaniker"), c => { c.kit.weapons.prim.rounds = 0 }), r = K.act(b, { type: "nachladen" }).battle
        assert.equal(r.units[0].ap, b.units[0].ap)
        assert.equal(K.reloadView(but(r, c => { c.kit.weapons.prim.rounds = 0 })).ap, b.kit.weapons.prim.stats.reload)
    },
    bollwerk() {
        const b = but(suit("wacht", { objects: [["sandsack", 4, 6]], foes: [{ id: "rostschuetzin", x: 4, y: 3 }] }), (c, h) => { h.ap = 1 }), low = K.act(b, { type: "deckung" }).battle
        more(hurtBy(bare(low)), hurtBy(low) * 1.1)
    },
    raserei() {
        const b = suit("keiler", { weapon: { base: "n_messer" }, slot: "nah", foes: [rag(4, 6, { hp: 1 }), rag(3, 6, { hp: 1 }), rag(8, 0)] }), first = hits(b, 20)[0].battle, ap = entry(b).ap
        assert.equal(first.units[0].ap, b.units[0].ap - ap + SET_FX.raserei)
        const second = hits(first, 20, { type: "angriff", uid: 3 })[0].battle
        assert.equal(second.units[0].ap, first.units[0].ap - ap)
    }
}
function hurtBy(b) { let n = 0; for (let i = 0; i < 40; i++) n += b.units[0].hp - turn(b, i).battle.units[0].hp; return n / 40 }
test("Sets: Liste vollständig", () => assert.deepEqual(Object.keys(SETS).sort(), Object.keys(SET_FX).concat("handgriff").sort()))
each("Set", SETS)

// ---- Rules from talents with where "kampf"

const rule = (id, more) => lab(Object.assign({ talents: talents(id) }, more)).b
const norule = b => but(b, c => { c.kit.rules = {} })
const RULE = {
    kopfunten() { const b = rule("kopfunten"); assert.equal(K.duckView(b).ap, 0); assert.equal(K.duckView(norule(b)).ap, COST.duck); assert.equal(K.act(b, { type: "deckung" }).battle.units[0].ap, b.units[0].ap) },
    nachsetzen() {
        const b = rule("nachsetzen", { ap: 30, foes: [rag(4, 5, { ausw: 60 })] }), r = many(b, HIT_ME, 60).runs, missed = r.find(one => !landed(one)).battle, hit = r.find(landed).battle, acc = b.kit.rules.nachsetzen.acc
        near(entry(missed).chance - entry(b).chance, acc, 1)
        assert.equal(entry(hit).chance, entry(b).chance)
        const next = many(missed, HIT_ME, 40).runs.find(landed).battle
        assert.equal(entry(next).chance, entry(b).chance)
    },
    standbein() {
        const b = rule("standbein", { objects: [["kiste", 4, 5]], foes: [rag(4, 4, { ausw: 20 })] }), gone = but(b, c => { c.moved = 1 })
        near(entry(b).max / entry(gone).max, 1 + b.kit.rules.standbein.dmg / 100, 0.03)
        more(entry(b).chance, entry(gone).chance + 5)
    },
    konter() {
        const b = rule("konter", { weapon: { base: "n_brech" }, slot: "nah", foes: [rag(4, 6)] })
        let n = 0
        for (let i = 0; i < 80; i++) { const r = turn(b, i).items; n += of(r, "konter").length; assert.ok(of(r, "konter").length <= 1) }
        near(n / 80, b.kit.rules.konter.chance / 100, 0.35, "zwei Hiebe je Runde möglich")
        more(n, 20)
        for (let i = 0; i < 20; i++) assert.equal(of(turn(norule(b), i).items, "konter").length, 0)
    },
    nachlauf() {
        const b = rule("nachlauf", { weapon: { base: "n_messer" }, slot: "nah", foes: [rag(4, 6, { hp: 1 }), rag(8, 0)] }), r = hits(b, 20)[0].battle
        assert.equal(K.freeSteps(r) - K.freeSteps(b), b.kit.rules.nachlauf.steps)
        assert.equal(K.freeSteps(hits(norule(b), 20)[0].battle), K.freeSteps(b))
    },
    handgemenge() {
        const b = rule("handgemenge", { weapon: { base: "n_messer" }, slot: "nah", ap: 30, foes: [rag(4, 6)] })
        let now = b
        for (let i = 0; i < 12; i++) now = K.act(now, HIT_ME).battle
        assert.equal(now.kit.turn.guard, b.kit.rules.handgemenge.max)
        more(hurt(but(now, c => { c.kit.turn = {} })), hurt(now) * 1.1)
    },
    fusssicher() {
        const b = rule("fusssicher", { zones: [["schlamm", 4, 8]] }), mud = m => m.x === 4 && m.y === 8
        assert.equal(K.moveOptions(b).find(mud).ap, COST.step)
        assert.equal(K.moveOptions(norule(b)).find(mud).ap, COST.rough)
        const fire = but(b, c => { c.zones = [{ kind: "strahlung", x: 4, y: 8, left: -1 }] }), lost = c => c.units[0].hp - K.act(c, { type: "zug", x: 4, y: 8 }).battle.units[0].hp
        near(lost(fire) / lost(norule(fire)), 1 - b.kit.rules.fusssicher.zone, 0.15)
    },
    wachsam() {
        const wish = { ambush: "gegner", raw: true, foes: [{ id: "pluenderer" }] }, out = [], plain = [], a = lab(Object.assign({ talents: talents("wachsam"), out }, wish)).b, b = lab(Object.assign({ out: plain }, wish)).b
        assert.equal(of(out, "hinterhalt").length, 0)
        assert.equal(of(plain, "hinterhalt").length, 1)
        assert.equal(a.units[0].ap - b.units[0].ap, COST.surprised)
        assert.equal(K.unitView(a, 1).ausw - K.unitView(but(a, c => { c.round = 2 }), 1).ausw, a.kit.rules.wachsam.ausw)
    },
    zweiteluft() {
        const b = rule("zweiteluft", { hp: 0.3, foes: [rag(4, 0, { status: { fessel: 1 } })] }), r = turn(b).items.filter(one => one.kind === "heilung")
        assert.equal(r[0].heal, Math.round(b.units[0].hpMax * b.kit.rules.zweiteluft.heal))
        assert.equal(turn(norule(b)).items.filter(one => one.kind === "heilung").length, 0)
        assert.equal(turn(but(b, (c, h) => { h.hp = h.hpMax })).items.filter(one => one.kind === "heilung").length, 0)
    },
    zwilling() {
        const b = lab({ talents: Object.assign(talents("zwilling"), knows("geschuetz")), ap: 30 }).b, put = (c, x) => K.act(c, { type: "faehigkeit", id: "geschuetz", x, y: 6 }), two = put(put(b, 3).battle, 5)
        assert.ok(two.ok)
        assert.equal(two.battle.units.filter(u => u.kind === "geschuetz").length, 2)
        assert.equal(put(two.battle, 4).ok, false)
    },
    nachsorge() {
        const { d, b } = lab({ talents: talents("nachsorge"), hp: 0.5 })
        d.battle = but(b, c => { c.result = "sieg"; c.turn = "ende" })
        near(K.finishBattle(d, []).healed / b.units[0].hpMax, b.kit.rules.nachsorge.heal, 0.01)
    },
    schnellverband() { const b = rule("schnellverband", { belt: ["binde"], hp: 0.5 }); assert.equal(K.useOptions(norule(b), 0).ap - K.useOptions(b, 0).ap, 1) },
    abwehr() {
        const b = rule("abwehr", { hp: 0.9, foes: [{ id: "spuckkroete", x: 4, y: 4 }] }), sick = c => { let n = 0; for (let i = 0; i < 40; i++) n += turn(c, i).battle.units[0].status.gift || 0; return n }
        more(sick(norule(b)), sick(b) * 1.1)
    },
    dosis() {
        const b = rule("dosis", { belt: ["binde"], hp: 0.5, foes: [rag(4, 5)], ap: 20 }), r = K.act(b, { type: "mittel", at: 0 }).battle
        near(entry(r).max / entry(b).max, 1 + b.kit.rules.dosis.dmg / 100, 0.03)
        assert.equal(entry(turn(r).battle).max, entry(r).max)
        assert.equal(entry(turn(turn(r).battle).battle).max, entry(b).max)
    },
    auftritt() {
        const b = rule("auftritt", { foes: [{ id: "rostschuetzin", x: 4, y: 3 }] }), beast = rule("auftritt", { foes: [{ id: "aschhund", x: 4, y: 6 }] }), aim = c => K.battleView(c).units[0].intent.chance
        const plan = c => { const r = K.act(c, { type: "deckung" }); return aim(r.battle) }
        near(plan(norule(b)) - plan(b), b.kit.rules.auftritt.acc, 1)
        assert.equal(plan(norule(beast)), plan(beast))
    },
    gefolge() {
        const b = lab({ talents: Object.assign(talents("gefolge"), knows("anheuern")), ap: 20 }).b, r = K.act(b, { type: "faehigkeit", id: "anheuern" }).battle
        near(K.hireCost(b) / K.hireCost(norule(b)), b.kit.rules.gefolge.cost, 0.02)
        assert.equal(b.kit.money - r.kit.money, K.hireCost(b))
        more(r.units.find(u => u.kind === "soeldner").mem.left, 50)
    },
    hinterhalt() { const b = rule("hinterhalt", { hidden: true }); near(entry(b).max / entry(norule(b)).max, 1 + b.kit.rules.hinterhalt.dmg / 100, 0.03) },
    langerschatten() {
        const b = lab({ talents: Object.assign(talents("langerschatten"), knows("verschwinden")) }).b, hide = c => K.act(c, { type: "faehigkeit", id: "verschwinden" }).battle.units[0].status.verborgen
        assert.equal(hide(b) - hide(norule(b)), b.kit.rules.langerschatten.turns)
    },
    niemand() {
        const b = rule("niemand", { hidden: true, ap: 30, foes: [rag(4, 5, { hp: 1 }), rag(5, 5, { hp: 1 }), rag(8, 0)] }), first = hits(b, 20)[0].battle
        assert.equal(first.units[0].hidden, true)
        assert.equal(hits(norule(b), 20)[0].battle.units[0].hidden, false)
        assert.equal(hits(first, 20, { type: "angriff", uid: 3 })[0].battle.units[0].hidden, false)
    }
}
test("Regeln aus Talenten: Liste vollständig", () => complete(RULE, RULES, Object.keys(RULES).filter(id => RULES[id].where !== "kampf")))
each("Regel", RULE)
