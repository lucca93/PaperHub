// WASTELAND, combat: all 22 enemies and 12 bosses. Each gets its turn, uses each of its abilities and does what its intent announces.
// Run: node --test tests/rules/oedland-kampf-gegner.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as K from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { ELITE, FOE, GROUP, HIT, RAGE, ROLE } from "../../modules/ch.paperhub.oedland/rules/balance/kampf.mjs"
import { ELITES, FOES, TRAITS_FOE, foe as dataOf } from "../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import { planAll, refresh } from "../../modules/ch.paperhub.oedland/rules/gegnerzug.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { gap } from "../../modules/ch.paperhub.oedland/rules/kampfkarte.mjs"
import { but, freeze, lab, many, seedOf, turn } from "../../tools/oedland/kampflabor.mjs"

const unit = (b, uid) => b.units.find(u => u.uid === uid) || null
const of = (items, kind) => items.filter(one => one.kind === kind)
const more = (a, b, what) => assert.ok(a > b, `${what || ""} ${a} sollte über ${b} liegen`)
const near = (a, b, wide, what) => assert.ok(Math.abs(a - b) <= wide, `${what || ""} ${a} statt ${b} (±${wide})`)
const ORDINARY = FOES.filter(one => !one.boss), BOSSES = FOES.filter(one => one.boss)
// Intervention in the save, after which ordinary intents adapt as after every deed of the character
const after = (b, change) => { const c = copy(b); change(c, c.units[0], c.units[1]); refresh(c); return freeze(c) }
// New intents after an intervention in the save
const replan = (b, change) => { const c = copy(b); change(c, c.units[0], c.units[1]); planAll(c); return freeze(c) }

test("22 Gegner und 12 Bosse, jeder mit zwei bis drei Phasen", () => {
    assert.deepEqual([ORDINARY.length, BOSSES.length], [22, 12])
    for (const one of BOSSES) {
        assert.ok(one.phases.length >= 2 && one.phases.length <= 3, one.id)
        const used = new Set(one.phases.flatMap(p => p.order))
        for (const s of one.skills) if (s.kind !== "nah" && s.kind !== "fern") assert.ok(used.has(s.id) || one.skills.some(o => o.then === s.id), `${one.id}: ${s.id} kommt in keiner Phase vor`)
    }
})

// ---- Watch one round: what is announced happens

const hits = { sum: 0, want: 0, wide: 0, n: 0 }
function witness(b, uid, seen, locked) {
    const u = unit(b, uid), it = u.intent, view = K.unitView(b, uid).intent, hero = b.units[0], r = turn(b), mine = r.items.filter(one => one.by === uid), name = `${u.kind}, ${it.kind} ${it.skill || ""}`
    assert.ok(view && view.text.length > 5 && view.sign, name + ": Absicht ohne Satz")
    // The fact sheet names every announced ability, with the same damage as the intent (an attack on the open side hits harder)
    if (it.skill) {
        const known = K.unitView(b, uid, true).skills.find(one => one.id === it.skill)
        assert.ok(known && known.text.length > 5 && known.sign, name + ": fehlt im Merkblatt")
        if (it.kind === "gross") assert.deepEqual(known.dmg, view.dmg, name)
        else if (view.dmg && known.dmg) assert.ok(view.dmg[1] <= known.dmg[1] * FOE.back + 1, name + ": " + view.dmg + " gegen " + known.dmg)
    }
    const first = of(mine, "angriff")[0]
    for (const one of of(mine, "angriff")) seen.add(one.skill)
    if (it.kind === "gross") {
        const go = of(mine, "gross")
        assert.equal(go.length, 1, name)
        assert.equal(go[0].skill, it.skill, name)
        assert.deepEqual(go[0].cells, view.cells, name)
        const got = of(mine, "treffer").filter(one => one.to[0] === 1), inside = view.cells.some(c => c.x === hero.x && c.y === hero.y)
        assert.equal(got.length, inside ? 1 : 0, name + ": Treffer nur auf den markierten Feldern")
        if (inside) assert.ok(got[0].dmg >= view.dmg[0] && got[0].dmg <= view.dmg[1], `${name}: ${got[0].dmg} nicht in ${view.dmg}`)
        seen.add(it.skill)
    } else if (it.kind === "nah" || it.kind === "fern" || it.kind === "sprung") {
        assert.ok(first, name + ": kein Angriff")
        assert.equal(first.skill, it.skill, name)
        assert.equal(first.shots, view.shots, name)
        if (first.hits && !first.crit) assert.ok(first.dmg >= view.dmg[0] * first.hits && first.dmg <= view.dmg[1] * first.hits, `${name}: ${first.dmg} nicht in ${view.dmg} × ${first.hits}`)
        const p = view.chance / 100
        hits.sum += first.hits; hits.want += p * first.shots; hits.wide += p * (1 - p) * first.shots; hits.n++
    } else if (it.kind === "zielen") {
        if (view.chance) { assert.equal(first.skill, it.skill, name) } else assert.equal(of(mine, "abbruch").length, 1, name)
    } else if (it.kind === "rufen") { assert.ok(of(mine, "ruf").length >= 2, name); seen.add(it.skill) }
    else if (it.kind === "staerken" || it.kind === "panzern") { const up = of(mine, "staerkung"); assert.equal(up.length, 1, name); for (const id of up[0].to) assert.ok(unit(r.battle, id).status[up[0].status] > 0, name); seen.add(it.skill) }
    else if (it.kind === "heilen") { const done = mine.some(one => one.kind === "heilung" && one.to[0] !== 1); assert.ok(done || of(mine, "abbruch").length === 1, name); if (done) seen.add(it.skill) }
    else if (it.kind === "versetzen") { const jump = of(mine, "zug").find(one => one.why === "sprung"); assert.ok(jump, name); more(gap(jump.from, jump.path[0]), 2, name); seen.add(it.skill) }
    else if (it.kind === "zuenden") {
        assert.equal(unit(r.battle, uid), null, name)
        const boom = of(r.items, "explosion")[0], me = boom.hits.find(h => h.uid === 1)
        assert.equal(!!me, view.cells.some(c => c.x === hero.x && c.y === hero.y), name)
        if (me) assert.ok(me.dmg >= view.dmg[0] && me.dmg <= view.dmg[1], name)
        seen.add(it.skill)
    } else if (it.kind === "naehern" && !locked && !dataOf(u.kind).traits.includes("fest")) { const now = unit(r.battle, uid); assert.ok(first || !now || of(mine, "zug").length, name + ": steht nur herum") }
    if (!locked && !dataOf(u.kind).traits.includes("fest")) assert.ok(mine.length, name + ": tut nichts")
    // There is always a way out, and every unit shows a new intent
    if (!r.battle.result) {
        const marks = K.marksOf(r.battle), marked = new Set(marks.map(m => m.y * 9 + m.x)), cells = K.moveOptions(r.battle).concat([K.hereView(r.battle)])
        assert.ok(cells.some(c => !marked.has(c.y * 9 + c.x)), name + ": kein Ausweg")
        for (const other of r.battle.units) assert.ok(other.uid === 1 || other.intent, name + ": ohne Absicht")
    }
    return r
}

const HELP = { flickspinne: "schreiter", moosmutter: "borkenkeiler" }
// Every fourth situation boxes the unit in: this way what otherwise only happens in distress also occurs
function scene(id, i, phase) {
    const spots = [[4, 7], [4, 6], [3, 5], [6, 7], [2, 6], [5, 8], [4, 5]], [x, y] = spots[i % spots.length], d = 1 + (i * 3) % 6, fy = Math.max(0, y - d), foes = [{ id, x: Math.min(8, Math.max(0, x + (i % 3 === 2 ? 1 : 0))), y: fy }]
    foes.push(HELP[id] ? { id: HELP[id], x: x > 4 ? 1 : 7, y: Math.max(0, fy - 1), hp: 60, hpMax: 400 } : id === "kettenboss" ? { id: "tuersteher", x: x > 4 ? 1 : 7, y: Math.max(0, fy - 1) } : null)
    let b = lab({ at: { x, y }, seed: seedOf(i + id.length * 31), foes: foes.filter(Boolean) }).b
    // The character in the lab carries nothing. With triple health it survives even the strongest blow and sees the next one
    b = replan(b, (c, h) => { h.hpMax *= 3; h.hp = h.hpMax })
    if (i % 4 === 3) b = replan(b, (c, h, u) => { u.mem.cd = {}; if (u.mem.phase !== undefined) u.mem.step = 0; h.x = 4; h.y = 7; u.x = 4; u.y = [6, 4, 3][(i >> 2) % 3]; c.units = c.units.filter(o => o.uid < 3 || Math.abs(o.x - 4) > 1 || Math.abs(o.y - u.y) > 1); for (let y = u.y - 1; y <= u.y + 1; y++) for (let x = 3; x <= 5; x++) if ((x !== u.x || y !== u.y) && (x !== h.x || y !== h.y)) c.objects.push({ id: 20 + y * 9 + x, kind: "sandsack", x, y, hp: 900 }) })
    else b = replan(b, (c, h, u) => { u.mem.cd = {}; if (u.mem.phase !== undefined) u.mem.step = 0 })
    if (phase) b = replan(b, (c, h, u) => { const steps = dataOf(id).phases; u.mem.phase = phase; u.mem.step = 0; u.mem.cd = {}; u.hp = Math.max(1, Math.floor(u.hpMax * steps[phase].at)); u.mem.more = steps.slice(1, phase + 1).reduce((n, p) => n + (p.gain && p.gain.dmg || 0), 0); u.apMax += steps.slice(1, phase + 1).reduce((n, p) => n + (p.gain && p.gain.ap || 0), 0) })
    return b
}
// Lets a unit act in many situations until everything has occurred, but at least for a while
function study(id, phase, want) {
    const seen = new Set(), first = 6
    for (let i = 0; i < 70; i++) {
        let b = scene(id, i, phase)
        for (let n = 0; n < 5 && !b.result && unit(b, 2); n++) {
            const life = unit(b, 2).hp, r = witness(b, 2, seen, i % 4 === 3)
            // Full health for both so that the observation continues
            b = r.battle.result ? r.battle : after(r.battle, (c, h) => { h.hp = h.hpMax; const u = unit(c, 2); if (u && phase !== undefined) u.hp = life; if (HELP[id] && c.units[2]) c.units[2].hp = 60; if (c.round > 7) c.round = 3 })
            // In every second situation the character also runs away once
            const far = i % 2 && n % 2 && !b.result && unit(b, 2) ? K.moveOptions(Object.assign({}, b, { units: b.units.map(u => u.uid === 1 ? Object.assign({}, u, { ap: 14 }) : u) })).filter(m => gap(m, unit(b, 2)) >= 3) : []
            if (far.length) b = replan(b, (c, h) => { const m = far[(i * 7 + n) % far.length]; h.x = m.x; h.y = m.y })
        }
        if (i >= first && want.every(s => seen.has(s))) return
    }
    assert.fail(`${id}${phase === undefined ? "" : " Phase " + (phase + 1)}: nie gesehen: ${want.filter(s => !seen.has(s))}`)
}
for (const one of ORDINARY) test("Gegner: " + one.id, () => study(one.id, undefined, one.skills.map(s => s.id)))
for (const one of BOSSES) test("Boss: " + one.id, () => {
    const blows = one.skills.filter(s => s.kind === "nah" || s.kind === "fern").map(s => s.id)
    one.phases.forEach((p, n) => study(one.id, n, p.order.filter(s => s !== "angriff").concat(n === 0 ? blows : [])))
    // The transition: below the threshold the phase changes, with a sentence and new values
    let b = lab({ foes: [{ id: one.id, x: 4, y: 4, ausw: 0 }], ap: 90 }).b
    for (let n = 1; n < one.phases.length; n++) {
        const low = but(b, (c, h, u) => { c.round = n; u.hp = Math.floor(u.hpMax * one.phases[n].at) + 1; c.kit.weapons.prim.rounds = 5; h.ap = 90 }), was = unit(low, 2), r = many(low, { type: "angriff", uid: 2 }, 30).runs.find(run => of(run.items, "phase").length), now = unit(r.battle, 2), gain = one.phases[n].gain || {}
        assert.deepEqual([of(r.items, "phase")[0].phase, of(r.items, "phase")[0].text, now.mem.phase, now.mem.step], [n + 1, one.phases[n].say, n, 0])
        assert.deepEqual(K.unitView(r.battle, 2).phase, { n: n + 1, of: one.phases.length })
    const able = K.unitView(r.battle, 2, true).skills.map(each => each.id)
    for (const id of one.phases[n].order) assert.ok(id === "angriff" || able.includes(id), one.id + " " + id)
        assert.equal(now.apMax - was.apMax, gain.ap || 0)
        if (gain.armor) assert.equal(now.armor, Math.round(was.armor * (1 + gain.armor / 100)))
        b = r.battle
    }
})
test("Endgegner wechseln je Runde höchstens einmal die Phase und fallen nicht in der Runde des Wechsels, und die Vorschau weiss es", () => {
    for (const one of BOSSES) {
        // A weapon that finishes everything with one hit
        let b = but(lab({ foes: [{ id: one.id, x: 4, y: 4, ausw: 0 }], ap: 90 }).b, (c, h, u) => { const s = c.kit.weapons.prim.stats; s.min = u.hpMax * 40; s.max = u.hpMax * 41 })
        const blow = () => { const r = many(but(b, (c, h) => { c.kit.weapons.prim.rounds = 5; h.ap = 90 }), { type: "angriff", uid: 2 }, 40).runs.find(run => of(run.items, "angriff").some(hit => hit.by === 1 && hit.hits)); assert.equal(K.checkBattle(r.battle), "", one.id); b = r.battle; return r.items }
        const shown = () => K.attackOptions(b).find(t => t.uid === 2).kills, last = one.phases.length - 1
        assert.ok(K.unitView(b, 2, true).traits.some(t => /höchstens einmal die Phase/.test(t.text)), one.id)
        for (let n = 1; n <= last; n++) {
            b = but(b, c => { c.round = n })
            assert.equal(shown(), 0, one.id)
            assert.deepEqual(of(blow(), "phase").map(p => p.phase), [n + 1], one.id)
            const left = unit(b, 2).hp, items = blow()
            assert.equal(left, n < last ? Math.floor(unit(b, 2).hpMax * one.phases[n + 1].at) + 1 : Math.round(unit(b, 2).hpMax * one.phases[n].at * FOE.boss.hold), one.id)
            assert.deepEqual([unit(b, 2).hp, unit(b, 2).mem.phase, of(items, "phase").length, of(items, "halt").length, shown()], [left, n, 0, 1, 0], one.id)
        }
        b = but(b, c => { c.round = last + 1 })
        more(shown(), 50, one.id)
        blow()
        assert.equal(unit(b, 2), null, one.id)
    }
})
test("Angezeigte Trefferchancen der Gegner stimmen über alle Beobachtungen", () => {
    more(hits.n, 400)
    near(hits.sum, hits.want, 4.2 * Math.sqrt(hits.wide), "Treffer")
})

// ---- Disrupting, dodging, covering

test("Angekündigtes lässt sich vermeiden und stören", () => {
    const boar = lab({ at: { x: 4, y: 6 }, foes: [{ id: "borkenkeiler", x: 4, y: 2 }] }).b, plan = replan(boar, (c, h, u) => { u.mem.cd = {} })
    let b = plan, i = 0
    while (unit(b, 2).intent.kind !== "gross" && i++ < 20) b = replan(boar, c => { c.rng = seedOf(i) })
    assert.equal(unit(b, 2).intent.kind, "gross")
    // To the side: no hit, the spaces stay where they were
    const away = K.moveOptions(b).find(m => m.x === 3 && m.y === 6), side = K.act(b, { type: "zug", x: 3, y: 6 }).battle
    assert.equal(away.danger < 2, true)
    assert.deepEqual(unit(side, 2).intent.cells, unit(b, 2).intent.cells)
    assert.equal(of(turn(side).items, "treffer").length, 0)
    // Too dazed: drops out, and the display says so beforehand
    const dizzy = but(b, (c, h, u) => { u.status.schock = 1; u.apMax = 5 }), shown = K.unitView(dizzy, 2).intent
    assert.deepEqual([shown.broken, shown.cells.length, K.marksOf(dizzy).length], [true, 0, 0])
    assert.equal(of(turn(dizzy).items, "abbruch").length, 1)
    // Smoke or wall takes away the long-range sight
    const scope = lab({ foes: [{ id: "fernblick", x: 4, y: 1 }] }).b, wall = but(scope, c => { c.objects.push({ id: 9, kind: "mauer", x: 4, y: 6, hp: 90 }) })
    assert.equal(unit(scope, 2).intent.kind, "zielen")
    assert.equal(of(turn(wall).items, "abbruch").length, 1)
    // Pushed away: lines and cones miss
    const shoved = lab({ at: { x: 4, y: 7 }, weapon: { base: "n_machete" }, slot: "nah", talents: null, foes: [{ id: "wachgeschuetz", x: 4, y: 3 }] }).b
    assert.ok(unit(shoved, 2).intent)
})
test("Ein verschobener Gegner führt seine Linie nicht mehr aus", () => {
    const b = but(lab({ at: { x: 4, y: 6 }, foes: [{ id: "borkenkeiler", x: 4, y: 2 }] }).b, (c, h, u) => { u.intent = { kind: "gross", skill: "anlauf", text: "Scharrt.", cells: [{ x: 4, y: 5 }, { x: 4, y: 6 }], dmg: [1, 2], aim: { x: 4, y: 6 }, own: true, broken: true } }), r = turn(b)
    assert.deepEqual([of(r.items, "abbruch").length, of(r.items, "treffer").length, K.unitView(b, 2).intent.broken], [1, 0, true])
})

// ---- Quirks

const plain = { id: "pluenderer", x: 4, y: 4 }
const QUIRKS = {
    rudel() { const pack = lab({ foes: [{ id: "aschhund", x: 4, y: 6 }, { id: "aschhund", x: 3, y: 6 }] }).b, alone = lab({ foes: [{ id: "aschhund", x: 4, y: 6 }] }).b; near(unit(pack, 2).intent.chance - unit(alone, 2).intent.chance, HIT.crowd, 1) },
    ruecken() { const open = lab({ foes: [{ id: "krallenlaeufer", x: 4, y: 6 }] }).b, duck = K.act(open, { type: "deckung" }).battle; near(unit(open, 2).intent.dmg[1] / unit(duck, 2).intent.dmg[1], FOE.back, 0.12) },
    schwarm() { const b = lab({ foes: [{ id: "motten", x: 4, y: 6 }], belt: ["splitter"] }).b, weak = but(b, (c, h, u) => { u.hp = 1 }), r = K.act(weak, { type: "deckung" }).battle; more(unit(b, 2).intent.dmg[1], unit(r, 2).intent.dmg[1]) },
    fliegt() { const b = lab({ at: { x: 4, y: 8 }, foes: [{ id: "motten", x: 4, y: 3 }], zones: Array.from({ length: 9 }, (_, x) => ["feuer", x, 5]) }).b, r = turn(b).battle; assert.equal(unit(r, 2).status.brand, undefined); assert.equal(unit(r, 2).hp, unit(b, 2).hp) },
    splitter() { const b = but(lab({ foes: [{ id: "glashirsch", x: 4, y: 5 }, { id: "tuersteher", x: 5, y: 5 }] }).b, (c, h, u) => { u.hp = 1 }), r = many(b, { type: "angriff", uid: 2 }, 20).runs.find(run => !unit(run.battle, 2)); more(unit(b, 3).hp, unit(r.battle, 3).hp) },
    schild() { const b = lab({ foes: [{ id: "tuersteher", x: 4, y: 4 }] }).b, far = K.attackOptions(b)[0], close = K.attackOptions(b, { x: 4, y: 6 })[0]; near(far.max / close.max, FOE.shield.part, 0.05) },
    deckt() { const b = lab({ foes: [{ id: "pluenderer", x: 4, y: 2 }, { id: "tuersteher", x: 3, y: 2 }] }).b, alone = lab({ foes: [{ id: "pluenderer", x: 4, y: 2 }] }).b; near(K.attackOptions(alone)[0].chance - K.attackOptions(b).find(t => t.uid === 2).chance, HIT.half, 1) },
    netz() { const b = lab({ foes: [{ id: "fernblick", x: 4, y: 3 }] }).b, moved = but(b, (c, h, u) => { u.mem.still = false }); near(K.attackOptions(moved)[0].chance - K.attackOptions(b)[0].chance, FOE.net, 1) },
    fest() { let b = lab({ foes: [{ id: "wachgeschuetz", x: 4, y: 3 }] }).b; for (let i = 0; i < 4; i++) { b = but(turn(b).battle, (c, h) => { h.hp = h.hpMax }); assert.deepEqual([unit(b, 2).x, unit(b, 2).y], [4, 3]) } },
    bombe() { const b = but(lab({ foes: [{ id: "rollbombe", x: 4, y: 3 }, { id: "tuersteher", x: 4, y: 2 }] }).b, (c, h, u) => { u.hp = 1 }), r = many(b, { type: "angriff", uid: 2 }, 20).runs.find(run => !unit(run.battle, 2)); assert.equal(of(r.items, "explosion").length, 1); more(unit(b, 3).hp, unit(r.battle, 3).hp) },
    rausch() { const b = lab({ foes: [{ id: "aschekind", x: 4, y: 6 }] }).b, low = K.act(but(b, (c, h, u) => { u.hp = Math.floor(u.hpMax * 0.3) }), { type: "deckung" }).battle; near(unit(low, 2).intent.dmg[1] / unit(b, 2).intent.dmg[1], FOE.rush, 0.12) },
    glutspur() { const b = lab({ at: { x: 4, y: 8 }, foes: [{ id: "gluttraeger", x: 4, y: 0 }], objects: [["mauer", 4, 7], ["mauer", 3, 7], ["mauer", 5, 7]] }).b, r = turn(b); assert.ok(of(r.items, "zug").length); more(r.battle.zones.filter(z => z.kind === "feuer").length, 0) },
    wurzelt() { const b = but(lab({ foes: [{ id: "b_borke", x: 4, y: 2 }], zones: [["busch", 4, 2]] }).b, (c, h, u) => { u.hp = Math.round(u.hpMax * 0.8) }); more(unit(turn(b).battle, 2).hp, unit(b, 2).hp) },
    spiegel() { const b = but(lab({ foes: [{ id: "b_glas", x: 4, y: 4, ausw: 0 }] }).b, c => c), r = many(b, { type: "angriff", uid: 2 }, 20).runs.find(run => of(run.items, "angriff")[0].hits); more(b.units[0].hp, r.battle.units[0].hp) }
}
test("Eigenarten: Liste vollständig, und jede kommt vor", () => {
    assert.deepEqual(Object.keys(QUIRKS).sort(), Object.keys(TRAITS_FOE).sort())
    for (const id of Object.keys(TRAITS_FOE)) assert.ok(FOES.some(one => one.traits.includes(id)), id)
})
for (const id of Object.keys(QUIRKS)) test("Eigenart: " + id, QUIRKS[id])

const pair = (elite, more1) => { const make = e => lab(Object.assign({ foes: [Object.assign({}, plain, { elite: e }), { id: "tuersteher", x: 5, y: 4 }] }, more1)).b; return [make([elite]), make(null)] }
const poisoned = (elite, status) => { const b = lab({ foes: [{ id: "aschhund", x: 4, y: 6, elite: [elite] }] }).b; let got = 0; for (let i = 0; i < 40; i++) if (turn(b, i).items.some(one => one.kind === "zustand" && one.status === status && one.to[0] === 1)) got++; more(got, 5, elite) }
const dies = b => many(but(b, (c, h, u) => { u.hp = 1; u.mem.veil = false }), { type: "angriff", uid: 2 }, 30).runs.find(run => !unit(run.battle, 2))
const TRAITED = {
    gepanzert() { const [a, b] = pair("gepanzert"); more(unit(a, 2).armor, unit(b, 2).armor * 1.5) },
    rasend() { const [a, b] = pair("rasend"); assert.equal(unit(a, 2).apMax - unit(b, 2).apMax, ELITE.rasend.ap); more(unit(a, 2).mem.pow, unit(b, 2).mem.pow * FOE.elite.dmg) },
    zaeh() { const [a, b] = pair("zaeh"); near(unit(a, 2).hp / unit(b, 2).hp, ELITE.zaeh * FOE.elite.hp, 0.05) },
    nachwachsend() { const a = but(pair("nachwachsend")[0], (c, h, u) => { u.hp = 20 }), burn = but(a, (c, h, u) => { u.status.brand = 1 }); more(unit(turn(a).battle, 2).hp, 20); assert.ok(unit(turn(burn).battle, 2).hp < 20) },
    giftig() { poisoned("giftig", "gift") }, geladen() { poisoned("geladen", "schock"); const a = pair("geladen")[0]; more(unit(a, 3).hp, unit(dies(a).battle, 3).hp) },
    glut() { poisoned("glut", "brand"); const a = pair("glut")[0]; more(unit(a, 2).res.feuer, 50); more(dies(a).battle.zones.filter(z => z.kind === "feuer").length, 5) },
    huschend() { const [a, b] = pair("huschend"); near(K.attackOptions(b)[0].chance - K.attackOptions(a)[0].chance, ELITE.huschend, 2) },
    spiegelnd() { const a = pair("spiegelnd")[0], r = many(a, { type: "angriff", uid: 2 }, 20).runs.find(run => of(run.items, "angriff")[0].hits); more(a.units[0].hp, r.battle.units[0].hp) },
    anfuehrend() { const [a, b] = pair("anfuehrend"), dmg = c => K.unitView(but(c, x => x), 3).intent.dmg[1]; more(dmg(a), dmg(b)) },
    verhuellt() { const [a, b] = pair("verhuellt"), lo = c => K.attackOptions(c)[0].max; near(lo(a) / lo(b), ELITE.verhuellt, 0.05); const r = many(a, { type: "angriff", uid: 2 }, 20).runs.find(run => of(run.items, "angriff")[0].hits).battle; near(K.attackOptions(r)[0].max, lo(b), 1) },
    splitternd() { const a = pair("splitternd")[0]; more(unit(a, 3).hp, unit(dies(a).battle, 3).hp) }
}
test("Eliteeigenschaften: Liste vollständig", () => assert.deepEqual(Object.keys(TRAITED).sort(), ELITES.map(one => one.id).sort()))
for (const id of Object.keys(TRAITED)) test("Elite: " + id, TRAITED[id])

// ---- Behaviour by kind

test("Schützen halten Abstand, Stürmer suchen die Nähe", () => {
    for (const one of ORDINARY) {
        const role = ROLE[one.role]
        // Turret and rolling bomb move differently, the chain captain pulls the character towards him
        if (one.role === "waechter" || one.role === "sprenger" || one.id === "kettenboss") continue
        let sum = 0, n = 0
        for (let i = 0; i < 4; i++) {
            let b = lab({ at: { x: 4, y: 6 }, seed: seedOf(i), foes: [{ id: one.id, x: 2 + i, y: role.keep ? 4 : 0 }], objects: [["kiste", 2, 3], ["kiste", 6, 3], ["mauer", 4, 2]] }).b
            for (let k = 0; k < 4 && !b.result; k++) { b = turn(b).battle; if (b.result) break; b = but(b, (c, h) => { h.hp = h.hpMax; c.round = 3 }); if (k > 1) { sum += gap(b.units[0], unit(b, 2)); n++ } }
        }
        if (role.keep) more(sum / n, 2.4, one.id); else more(2.3, sum / n, one.id)
    }
})
test("Schützen stehen meist in Deckung, wenn es welche gibt", () => {
    let covered = 0, n = 0
    for (const id of ["rostschuetzin", "deserteur"]) for (let i = 0; i < 8; i++) {
        const b = lab({ at: { x: 4, y: 8 }, seed: seedOf(i), foes: [{ id, x: 1 + i % 7, y: 1 }], objects: [["kiste", 2, 4], ["kiste", 4, 4], ["kiste", 6, 4], ["sandsack", 3, 2]] }).b, r = turn(turn(b).battle).battle
        if (r.result) continue
        n++
        if (K.attackOptions(r)[0].cover > 0 || K.attackOptions(r)[0].reason) covered++
    }
    more(covered / n, 0.7)
})
test("Feuer und Minen umgehen sie, wenn ein anderer Weg offen ist", () => {
    const b = lab({ at: { x: 4, y: 8 }, foes: [{ id: "pluenderer", x: 4, y: 2 }], zones: [["feuer", 4, 3], ["feuer", 4, 4], ["feuer", 4, 5], ["feuer", 3, 4]] }).b
    for (let i = 0; i < 10; i++) for (const one of of(turn(b, i).items, "zug")) assert.ok(one.path.every(c => !b.zones.some(z => z.x === c.x && z.y === c.y)))
})

// ---- Groups

test("Gruppen halten die Bedrohung ein und bleiben auf dem Feld überschaubar", () => {
    const pool = ORDINARY.map(one => [one.id, 1])
    for (let i = 0; i < 240; i++) {
        const size = ["leicht", "normal", "schwer"][i % 3], lv = 1 + i % 40, d = { rng: seedOf(i) }, list = K.enemyGroup(d, { pool, lv, size, elites: i % 4 === 0 ? 1 : 0 }), sum = list.reduce((n, one) => n + dataOf(one.id).threat, 0), want = { leicht: GROUP.easy, normal: GROUP.normal, schwer: GROUP.hard }[size]
        assert.ok(list.length >= 1 && list.length <= 7, `${list.length} Gegner`)
        assert.ok(sum <= (want + GROUP.over) * (1 + GROUP.perLevel * 40) + 0.01, `${size} auf ${lv}: ${sum}`)
        for (const one of list) assert.ok(one.lv >= 1 && dataOf(one.id))
    }
    assert.deepEqual(K.enemyGroup({ rng: 1 }, { pool: [], lv: 5, size: "normal" }), [])
})

// ---- Nothing hangs

test("Volle Felder mit allen Arten laufen durch und enden", () => {
    for (let i = 0; i < 12; i++) {
        const foes = Array.from({ length: 6 }, (_, n) => ({ id: FOES[(i * 7 + n * 5) % FOES.length].id, x: 1 + n, y: n % 3 })).filter((f, n, all) => !dataOf(f.id).boss || all.findIndex(o => dataOf(o.id).boss) === n)
        let b = lab({ lv: [1, 10, 25, 40][i % 4], seed: seedOf(i), foes, objects: [["mauer", 4, 6], ["fass", 5, 5], ["gasflasche", 3, 5], ["kiste", 6, 6]] }).b, n = 0, steps = 0
        while (!b.result && n++ < RAGE.tone + RAGE.boss + 12) {
            let r = K.act(b, { type: "ende" }); b = r.battle
            while (b.turn === "gegner") { r = K.enemyStep(b); b = freeze(r.battle); assert.ok(++steps < 2000); more(17, b.units.length) }
        }
        assert.equal(b.result, "niederlage")
    }
})
test("Eingemauert: niemand wirft, niemand hängt, der Ton beendet es", () => {
    const wall = [["mauer", 3, 7], ["mauer", 5, 7], ["mauer", 3, 6], ["mauer", 4, 6], ["mauer", 5, 6], ["mauer", 3, 8], ["mauer", 5, 8]]
    for (const one of FOES) {
        let b = lab({ foes: [{ id: one.id, x: 4, y: 2 }], objects: wall, at: { x: 4, y: 8 } }).b, n = 0
        while (!b.result && n++ < 45) b = turn(b).battle
        assert.ok(b.result, one.id)
    }
})
