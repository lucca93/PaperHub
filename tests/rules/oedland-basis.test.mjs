// Base, research, end of day and workshop views. Guiding idea: what a view promises is measured here.
// Every statement of a facility level and every effect of a project is compared with what the evaluating code really does.
import test from "node:test"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"

const R = new URL("../../modules/ch.paperhub.oedland/rules/", import.meta.url)
const [kern, werte, held, geg, inv, werk, handel, basis, beute, weg, kampf, kern2, dbasis, dforsch, dplan, dwaffen, dausr, dmod, dbesond, dhaendler, bal, bheld, grund] = await Promise.all(
    ["kern", "werte", "held", "gegenstand", "inventar", "handwerk", "handel", "basis", "beute", "wegkarte", "kampf", "kampfkern", "data/basis", "data/forschung", "data/plaene", "data/waffen", "data/ausruestung", "data/module", "data/besonderes", "data/haendler", "balance/basis", "balance/held", "balance/grund"].map(name => import(new URL(name + ".mjs", R))))
const { ROOMS } = dbasis, { PROJECTS } = dforsch, { QUALITIES } = dmod, { RARITIES } = dbesond, TRADER_IDS = dhaendler.TRADERS.map(one => one.id), MATS = dausr.MATS.map(one => one.id)

// ---- Tools

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const thaw = value => JSON.parse(JSON.stringify(value))
const DAY = { tag: { parts: ["hero", "goods", "base"], run(d, action, out) { basis.dailyYield(d, out, action.steps); d.day++ } } }
const TABLE = Object.assign({}, held.ACTIONS, inv.ACTIONS, werk.ACTIONS, handel.ACTIONS, basis.ACTIONS, DAY)
// No undefined, NaN or empty spots in texts, no broken numbers anywhere in a result
function tidy(value, where) {
    if (typeof value === "number") assert.ok(Number.isFinite(value), "Zahl kaputt: " + where)
    else if (typeof value === "string") assert.ok(!/undefined|NaN|\bnull\b|\[object|  |[^ ]«»|ß/.test(value), where + ": " + value)
    else if (value && typeof value === "object") for (const key of Object.keys(value)) { assert.notEqual(value[key], undefined, where + "." + key + " fehlt"); tidy(value[key], where + "." + key) }
    return value
}
function act(state, action) {
    freeze(state)
    const done = kern.perform(TABLE, state, action)
    assert.deepEqual(kern.perform(TABLE, state, action), done, "nicht wiederholbar: " + action.type)
    if (!done.ok) { assert.match(done.error, /^[A-ZÄÖÜ«0-9].{8,}[.]$/, action.type + ": " + done.error); tidy(done.error, action.type); return done }
    tidy(done.state, "Zustand nach " + action.type)
    for (const one of done.items) assert.ok(one.kind && typeof one.text === "string" && one.text.length > 3 && !/undefined|NaN|null/.test(one.text), JSON.stringify(one).slice(0, 200))
    assert.ok(done.state.goods.money >= 0 && Object.values(done.state.goods.mats).every(n => n > 0 && Number.isInteger(n)), "Vorrat unter null nach " + action.type)
    for (const part of kern.PARTS) if (done.state[part] !== state[part]) assert.ok(TABLE[action.type].parts.includes(part), action.type + " ändert " + part)
    return done
}
const must = (state, action) => { const done = act(state, action); assert.ok(done.ok, JSON.stringify(action) + " " + done.error); return done }
function start(seed, change) {
    const s = { v: 1, seed, rng: seed, nextId: 1, day: 5, seconds: 0, difficulty: "normal", hero: null, stash: { items: [], loadouts: [null, null, null] }, goods: null, base: dbasis.newBase(), world: { regions: {}, zone: 0, flags: {} }, trade: {}, quests: { main: { chapter: 1, step: 0, progress: 0, done: false }, active: [], board: [], done: {}, rep: { gilde: 0, ziegel: 0, lampe: 0, wacht: 0 }, ending: null }, trip: null, battle: null, chronicle: {}, news: [] }
    s.hero = held.newHero(s, { name: "Test", origin: "kaserne" })
    s.goods = held.startGoods("kaserne")
    if (change) change(s)
    return s
}
const wealthy = s => { s.goods.money = 500000; for (const id of MATS) s.goods.mats[id] = 20000; for (const one of dausr.USES) s.goods.uses[one.id] = 20; for (const one of dwaffen.AMMO) s.goods.ammo[one.id] = 500 }
// Everything a project requires, without the project itself
function before(id) { const out = []; const add = one => { for (const need of dforsch.project(one).need) if (!out.includes(need)) { add(need); out.push(need) } }; add(id); return out }
// Random state somewhere in the game
function anywhere(seed) {
    return start(seed, s => {
        const d = { rng: kern.seedFrom(seed, "irgendwo"), nextId: 1000 }, n = (lo, hi) => kern.whole(d, lo, hi)
        s.hero.level = n(1, 40); s.day = n(1, 300); s.world.zone = s.hero.level === 40 ? n(0, 12) : 0
        for (const one of ROOMS) s.base.rooms[one.id] = Math.max(s.base.rooms[one.id], n(0, 5))
        for (const one of PROJECTS) if (one.need.every(id => dbasis.isDone(s.base, id)) && kern.chance(d, 55)) s.base.research.done.push(one.id)
        const open = PROJECTS.filter(one => !dbasis.isDone(s.base, one.id))
        if (open.length && kern.chance(d, 50)) s.base.research.active = { id: kern.pick(d, open).id, left: n(1, 4) }
        s.base.known = dplan.PLANS.filter(() => kern.chance(d, 60)).map(one => one.id)
        const poor = kern.chance(d, 35)
        s.goods.money = poor ? n(0, 200) : n(200, 9000)
        s.goods.mats = {}
        for (const id of MATS) { const have = n(0, poor ? 20 : 400); if (have) s.goods.mats[id] = have }
        for (const one of dausr.USES) if (kern.chance(d, 70)) s.goods.uses[one.id] = n(1, 9)
        for (const id of Object.keys(s.quests.rep)) s.quests.rep[id] = n(-350, 1700)
        for (const id of ["nachtschicht", "bettruhe", "bauherr", "kasse", "vorrang"]) if (kern.chance(d, 40)) { const talent = { nachtschicht: "te_nacht", bettruhe: "me_bett", bauherr: "ha_handschlag", kasse: "ha_adressen", vorrang: "ha_theke" }[id]; s.hero.talents[talent] = n(1, 2) }
        s.hero.attrPoints = n(0, 1); s.hero.talentPoints = n(0, 1)
        const lv = werk.gearLevel(s)
        for (let i = 0; i < 26; i++) s.stash.items.push(geg.rollItem(d, { lv, luck: 150, maxRar: 5 }))
        for (const base of ["o_rot", "l_kurz", "m_gross"]) for (let i = 0; i < 4; i++) s.stash.items.push(geg.makeMod(d, { base, q: 1 + (seed + i) % 2 }))
        for (const item of s.stash.items.slice()) for (const slot of held.slotsFor(item)) if (kern.chance(d, 25)) { s.stash.items = s.stash.items.filter(one => one !== item && one !== s.hero.equip[slot]); s.hero.equip[slot] = item; break }
        for (const slot of dausr.EQUIP) { const item = s.hero.equip[slot]; if (item && geg.durMaxOf(item)) item.dur = Math.round(geg.durMaxOf(item) * n(0, 10)) / 10 }
        for (const item of s.stash.items) if (kern.chance(d, 8)) item.fav = true
        s.hero.rad = n(0, 90); s.hero.hp = Math.max(1, Math.round(held.hpMaxOf(s) * n(1, 10) / 10))
        s.nextId = 5000
    })
}
const number = text => { const found = String(text).replace(/’/g, "").match(/\d+/); return found ? Number(found[0]) : 0 }
const names = ids => ids.length ? ids.map(id => dausr.use(id).name).join(", ") : "nichts"
const listed = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " und " + list[list.length - 1]

// ---- Data

test("Daten: neun Einrichtungen, dreissig Projekte, vollständige Texte ohne Wiederholung", () => {
    assert.equal(ROOMS.length, 9)
    assert.equal(PROJECTS.length, 30)
    const seen = new Set(), text = t => { assert.ok(t.length > 12 && !seen.has(t), "doppelt oder leer: " + t); seen.add(t); assert.ok(!/ß|!|"/.test(t), t) }
    for (const one of ROOMS) { assert.equal(one.stages.length, bal.ROOM_MAX); assert.equal(bal.ROOM_COST[one.id].length, bal.ROOM_MAX); one.stages.forEach(text); text(one.empty); text(one.short) }
    const rowOf = {}, perks = new Set()
    for (const one of PROJECTS) {
        text(one.text)
        assert.ok(!seen.has(one.name)); seen.add(one.name)
        rowOf[one.id] = one.row
        assert.ok(dforsch.BRANCHES.some(branch => branch.id === one.branch) && one.row >= 1 && one.row <= 5)
        for (const id of one.need) assert.ok(rowOf[id] < one.row, one.id + " verlangt " + id)
        assert.ok(Object.keys(one.mats).every(id => dausr.mat(id)) && Object.keys(one.stats || {}).every(id => werte.stat(id)) && one.plans.every(id => dplan.plan(id)), one.id)
        for (const key of Object.keys(one.perks || {})) perks.add(key)
        const lines = tidy(dforsch.effectLines(one), one.id)
        assert.ok(lines.length >= 1 && lines.length === Object.keys(one.stats || {}).length + Object.keys(one.perks || {}).length + ["mats", "uses", "ammo"].reduce((n, part) => n + Object.keys(one.day && one.day[part] || {}).length, 0) + one.plans.length, one.id)
    }
    for (const branch of dforsch.BRANCHES) for (let row = 1; row <= 5; row++) assert.equal(PROJECTS.filter(one => one.branch === branch.id && one.row === row).length, 2, branch.id + row)
    // No plan without a way to it: from research or through loot and traders (rollPlan)
    const d = { rng: 3 }, known = []
    for (let i = 0; i < 400; i++) { const id = dplan.rollPlan(d, { lv: 40, known }); if (!id) break; known.push(id) }
    assert.equal(known.length, dplan.PLANS.length)
})

// ---- Upgrade

// State in which exactly this level has just become possible
function justEnough(id, stage) {
    const next = bal.ROOM_COST[id][stage]
    return start(9, s => {
        s.base.rooms[id] = stage
        const draw = dbasis.drawOf(id, stage + 1)
        if (id !== "generator") for (let g = 0; g <= 5 && bal.POWER[s.base.rooms.generator] < draw; g++) s.base.rooms.generator = g
        s.hero.level = next.level
        if (next.rep) s.quests.rep[next.rep[1][next.rep[1].length - 1]] = next.rep[0]
        s.goods.money = next.money
        s.goods.mats = Object.assign({}, next.mats)
    })
}
test("Ausbau: jede Einrichtung, jede Stufe, Kosten und jede Bedingung einzeln", () => {
    let done = 0, refused = 0
    for (const one of ROOMS) for (let stage = (one.id in bal.ROOM_START) ? 1 : 0; stage < bal.ROOM_MAX; stage++) {
        const next = bal.ROOM_COST[one.id][stage], s = justEnough(one.id, stage), action = { type: "basis.ausbauen", room: one.id }, view = basis.roomView(s, one.id), result = must(s, action), after = result.state
        assert.ok(view.upgrade.can && !view.upgrade.reason && view.upgrade.to === stage + 1 && view.upgrade.needs.every(need => need.ok))
        assert.equal(after.base.rooms[one.id], stage + 1)
        assert.equal(after.goods.money, 0)
        assert.deepEqual(after.goods.mats, {})
        assert.ok(result.items[0].kind === "ausbau" && result.items[0].text.includes(one.name) && result.items[0].text.includes(one.stages[stage]))
        // Before and after: every level changes something, namely exactly what the room then says
        assert.ok(view.upgrade.changes.length >= 1, one.id + " " + stage + " bringt nichts")
        const now = basis.roomView(after, one.id)
        for (const change of view.upgrade.changes) { assert.notEqual(change.before, change.after); assert.equal(now.facts.find(fact => fact.id === change.id).text, change.after); if (stage) assert.equal(view.facts.find(fact => fact.id === change.id).text, change.before) }
        assert.equal(now.facts.filter((fact, i) => stage && fact.text !== view.facts[i].text).length, stage ? view.upgrade.changes.length : 0)
        done++
        const without = (change, pattern) => { const poor = thaw(s); change(poor); const r = act(poor, action), v = basis.roomView(poor, one.id).upgrade; assert.ok(!r.ok && pattern.test(r.error), one.id + stage + ": " + r.error); assert.equal(v.reason, r.error); assert.ok(!v.can); refused++ }
        if (next.money) without(p => { p.goods.money-- }, /^Dir fehlt 1 Marke\.$/)
        for (const id of Object.keys(next.mats)) without(p => { p.goods.mats[id]--; if (!p.goods.mats[id]) delete p.goods.mats[id] }, new RegExp("^Dir fehlt 1 " + dausr.mat(id).name))
        if (next.level > 1) without(p => { p.hero.level-- }, new RegExp("Heldenstufe " + next.level))
        if (next.rep) without(p => { for (const id of next.rep[1]) p.quests.rep[id] = next.rep[0] - 1 }, /^Es fehlt «/)
        if (dbasis.drawOf(one.id, stage + 1) > dbasis.drawOf(one.id, stage)) without(p => { p.base.rooms.generator = 0 }, /Generator/)
        without(p => { p.trip = { steps: 1, items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} } } }, /Basis/)
    }
    assert.equal(done, 43)
    assert.ok(refused > 200, String(refused))
    const full = start(1, s => { wealthy(s); s.hero.level = 40; for (const one of ROOMS) s.base.rooms[one.id] = 5 })
    for (const one of ROOMS) { assert.ok(!act(full, { type: "basis.ausbauen", room: one.id }).ok); assert.equal(basis.roomView(full, one.id).upgrade, null) }
    for (const room of ["keller", undefined, null, 7, "toString", "constructor"]) assert.ok(!act(full, { type: "basis.ausbauen", room }).ok, String(room))
    assert.equal(basis.roomView(full, "keller"), null)
})

test("Ausbau: der ganze Weg von Stufe 1 bis 40 ist möglich, höchstens drei Heldenstufen ohne neuen Ausbau, der Strom reicht genau", () => {
    let s = start(2, wealthy), lonely = 0
    for (const id of Object.keys(s.quests.rep)) s.quests.rep[id] = 400
    let done = 0
    for (let level = 1; level <= 40; level++) {
        s = thaw(s)
        s.hero.level = level
        if (level === 16) s.base.research.done.push("v_puffer")
        let fresh = 0
        for (let more = true; more;) { more = false; for (const id of ["generator"].concat(ROOMS.map(one => one.id))) { const r = act(s, { type: "basis.ausbauen", room: id }); if (r.ok) { s = r.state; more = true; fresh++; done++ } } }
        lonely = fresh ? 0 : lonely + 1
        if (level <= 33) assert.ok(lonely <= 3, "Mehr als drei Stufen lang nichts Neues vor Stufe " + level)
    }
    assert.equal(done, 43)
    assert.equal(dbasis.powerUsed(s.base), 24)
    assert.equal(bal.POWER[5], 24)
    // Costs rise with every level of a room
    const worth = cost => cost.money + Object.keys(cost.mats).reduce((n, id) => n + cost.mats[id] * dausr.mat(id).value, 0)
    for (const one of ROOMS) for (let i = 1; i < 5; i++) { const now = bal.ROOM_COST[one.id][i], last = bal.ROOM_COST[one.id][i - 1]; assert.ok(worth(now) > worth(last) * 1.3 && now.level > last.level, one.id + i); for (const id of Object.keys(now.mats)) assert.ok(dausr.mat(id).from <= now.level + 1, one.id + (i + 1) + " verlangt " + id + " zu früh") }
})

test("«Handschlag» senkt nur die Marken, Vorschau und Rechnung stimmen überein", () => {
    for (const rank of [1, 2]) {
        const s = start(4, one => { wealthy(one); one.hero.level = 20; one.hero.talents.ha_handschlag = rank }), less = held.heroStats(s).rules.bauherr.less, view = basis.roomView(s, "schmiede").upgrade, r = must(s, view.action), cost = bal.ROOM_COST.schmiede[0]
        assert.equal(s.goods.money - r.state.goods.money, Math.ceil(cost.money * (1 - less / 100)))
        assert.equal(view.cost.lines[0].need, s.goods.money - r.state.goods.money)
        for (const id of Object.keys(cost.mats)) assert.equal(s.goods.mats[id] - r.state.goods.mats[id], cost.mats[id])
    }
})

// ---- Statements per level against the actual effect

const highest = (list, works) => { let top = null; for (const one of list) if (works(one)) top = one; return top }
const night = (s, steps) => { const r = must(s, { type: "tag", steps }); return { state: r.state, items: r.items } }
function gained(s, part, id) { return (night(s).state.goods[part][id] || 0) - (s.goods[part][id] || 0) }
const MEASURE = {
    werkstatt(s) {
        const make = q => act(s, { type: "werk.modul", base: "o_kimme", q }).ok, top = highest([1, 2, 3, 4, 5], make)
        const fuse = highest([2, 3, 4, 5], q => { const three = Object.assign({}, s, { stash: Object.assign({}, s.stash, { items: [1, 2, 3].map(i => geg.makeMod({ rng: 1, nextId: 7000 + i }, { base: "o_rot", q: q - 1 })) }) }), r = act(three, { type: "werk.verbinden", ids: [7001, 7002, 7003] }); if (r.ok) assert.ok(r.state.stash.items.length === 1 && r.state.stash.items[0].q === q); return r.ok })
        return { craft: top ? "bis «" + QUALITIES[top - 1] + "»" : "noch nicht", fuse: fuse ? "bis «" + QUALITIES[fuse - 1] + "»" : "noch nicht", tools: names(Object.keys(bal.TOOL_AT).filter(id => act(s, { type: "werk.mittel", id }).ok)), salvage: more => { assert.ok(Math.abs(werk.salvageShare(s, {}) - bal.SALVAGE.base * (1 + more / 100)) < 1e-9) } }
    },
    schmiede(s) {
        const worn = Object.assign(geg.makeWeapon({ rng: 5, nextId: 8000 }, { base: "g_steppe", lv: 1, rar: 3 }), { dur: 0 }), dear = Object.assign(geg.makeWeapon({ rng: 5, nextId: 8001 }, { base: "x_zeit", lv: 90, rar: 3 }), { dur: 0 })
        const with2 = Object.assign({}, s, { stash: Object.assign({}, s.stash, { items: [worn, dear] }) }), fixed = act(with2, { type: "werk.reparieren", id: 8001 }), full = werk.repairCost(dear, 0).money, paid = fixed.ok ? with2.goods.money - fixed.state.goods.money : 0
        const top = highest([0, 1, 2, 3, 4], rar => act(s, { type: "werk.waffe", base: "p_kurz", rar }).ok), rise = highest(Array.from({ length: 89 }, (_, i) => i + 1), n => { const r = act(with2, { type: "werk.heben", id: 8000, n }); return r.ok })
        const made = act(s, { type: "werk.waffe", base: "p_kurz", rar: 0 }), level = rise ? rise + 1 : 0
        if (made.ok) assert.equal(made.items[0].item.lv, level, "Herstellen und Heben reichen verschieden weit")
        return { repair: fixed.ok ? (n => { assert.ok(Math.abs(paid / full - (1 - n / 100)) < 0.01, paid + " von " + full) }) : "nein", craft: top === null ? "nein" : "bis " + RARITIES[top].name, level: !level ? "nein" : level === werk.gearLevel(s) ? "ohne Grenze" : "bis Stufe " + level, reroll: act(with2, { type: "werk.zusatz", id: 8000, at: 0 }).ok ? "ja" : "nein", refine: act(with2, { type: "werk.seltenheit", id: 8000 }).ok ? "ja" : "nein" }
    },
    lager(s) {
        const max = inv.capacity(s).max, fill = n => Object.assign({}, s, { stash: Object.assign({}, s.stash, { items: Array.from({ length: n }, (_, i) => geg.makeMod({ rng: 1, nextId: 9000 + i }, { base: "o_rot", q: 1 })) }) })
        const at = fill(max - 1).stash.items.length + 1, offer = handel.traderView(s, "oda").offers.find(one => one.kind === "item")
        assert.ok(act(fill(max - 1), { type: "handel.kaufen", trader: "oda", at: offer.at }).ok && !act(fill(max), { type: "handel.kaufen", trader: "oda", at: offer.at }).ok)
        return { store: String(at) }
    },
    kranken(s) {
        const hurt = Object.assign({}, s, { hero: Object.assign({}, s.hero, { hp: 1, rad: 0 }) }), max = held.hpMaxOf(s), home = night(hurt).state.hero.hp - 1, rest = must(hurt, { type: "basis.ruhen" }).state.hero.hp - 1, near = (value, part) => assert.ok(Math.abs(value - Math.min(max - 1, max * part / 100)) <= 1, value + " statt " + part + " %")
        const kit = gained(s, "uses", "tasche"), learned = Object.assign({}, s, { hero: Object.assign({}, s.hero, { talents: Object.assign({}, s.hero.talents, { fe_hand: 1 }) }) })
        return { kit: String(kit), home: n => near(home, n), rest: n => near(rest, n), med: names(Object.keys(bal.MED_AT).filter(id => act(s, { type: "werk.mittel", id }).ok)), relearn: act(learned, { type: "held.umlernen" }).ok ? "ja" : "nein" }
    },
    handel(s) {
        const plain = Object.assign({}, s, { base: dbasis.newBase() }), terms = handel.priceTerms(s, "oda"), old = handel.priceTerms(plain, "oda")
        return {
            stand: listed(TRADER_IDS.filter(id => { let always = true; for (let day = 1; day < 30; day++) always = always && handel.visitOf(Object.assign({}, s, { day }), id).here; return always }).map(id => dhaendler.trader(id).name)), price: n => assert.equal(terms.total - old.total, n),
            stock: String(handel.tableOf(s, "oda").made.length - handel.tableOf(plain, "oda").made.length), purse: n => assert.ok(Math.abs(handel.purseMax(s, "oda") / handel.purseMax(plain, "oda") - 1 - n / 100) < 0.01), rent: night(s).state.goods.money - s.goods.money + " Marken"
        }
    },
    forschung(s) {
        const top = highest([1, 2, 3, 4, 5], row => PROJECTS.filter(one => one.row === row).every(one => act(Object.assign({}, s, { base: Object.assign({}, s.base, { research: { done: before(one.id), active: null } }) }), { type: "basis.forschen", id: one.id }).ok)), one = PROJECTS.find(each => each.row === 5), sum = cost => cost.money
        return { row: top ? "bis Reihe " + top : "keine", cost: n => assert.ok(Math.abs(sum(basis.projectCost(s.base, one)) / bal.LAB_COST[4].money - (1 - n / 100)) < 0.01), days: n => assert.equal(bal.LAB_COST[4].days - basis.projectDays(s, one), n) }
    },
    wasser(s) { const hot = Object.assign({}, s, { hero: Object.assign({}, s.hero, { rad: 100 }) }); return { ration: String(gained(s, "uses", "ration")), jod: String(gained(s, "uses", "jod")), rad: "−" + (100 - night(hot).state.hero.rad) } },
    generator(s) {
        // This many levels from 3 upwards can really be built
        let now = s, n = 0
        for (let more = true; more;) { more = false; for (const one of ROOMS) if (one.id !== "generator") { const r = act(now, { type: "basis.ausbauen", room: one.id }); if (r.ok) { if (r.state.base.rooms[one.id] >= bal.POWER_FROM) n++; now = r.state; more = true } } }
        assert.ok(dbasis.powerUsed(now.base) <= dbasis.powerMade(now.base))
        return { power: n ? "für " + n + (n === 1 ? " Ausbaustufe" : " Ausbaustufen") : "keiner", cell: String(gained(s, "ammo", "zelle")) }
    },
    gewaechs(s) { return { stoff: String(gained(s, "mats", "stoff")), chemie: String(gained(s, "mats", "chemie")), salbe: String(gained(s, "uses", "salbe")) } }
}
test("Einrichtungen: jede Angabe jeder Stufe stimmt mit der wirklichen Wirkung überein", () => {
    let checked = 0
    for (const one of ROOMS) for (let stage = (one.id in bal.ROOM_START) ? 1 : 0; stage <= 5; stage++) {
        const s = start(12, each => { wealthy(each); each.hero.level = 40; each.world.zone = 4; each.base.rooms[one.id] = stage; for (const id of Object.keys(each.quests.rep)) each.quests.rep[id] = 0 })
        if (one.id === "generator") for (const id of Object.keys(s.quests.rep)) s.quests.rep[id] = 360
        const real = MEASURE[one.id](freeze(s)), facts = basis.factsOf(one.id, stage)
        assert.deepEqual(facts.map(fact => fact.id).sort(), Object.keys(real).sort(), one.id)
        for (const fact of facts) { checked++; if (typeof real[fact.id] === "function") real[fact.id](number(fact.text)); else assert.equal(fact.text, real[fact.id], one.id + " " + stage + ": " + fact.name) }
        if (stage) assert.deepEqual(basis.roomView(s, one.id).facts, facts)
        // What the room shows as daily delivery is exactly this room's share
        const all = night(s).items.find(each => each.kind === "lieferung").text
        for (const line of basis.roomView(s, one.id).day) assert.ok(all.includes(line), line + " fehlt in " + all)
    }
    assert.ok(checked > 150, String(checked))
})

// ---- Research

test("Forschung: alle dreissig Projekte über echte Tage, Kosten, Dauer, Voraussetzungen, Baupläne", () => {
    let s = start(21, one => { wealthy(one); one.base.rooms.forschung = 1; one.hero.level = 40 }), days = 0
    assert.ok(!act(Object.assign({}, s, { base: dbasis.newBase() }), { type: "basis.forschen", id: "f_presse" }).ok)
    for (const id of ["nichts", undefined, null, "constructor"]) assert.ok(!act(s, { type: "basis.forschen", id }).ok)
    for (let row = 1; row <= 5; row++) for (const one of PROJECTS.filter(each => each.row === row)) {
        s = Object.assign({}, s, { base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { forschung: row - 1 }) }) })
        assert.match(act(s, { type: "basis.forschen", id: one.id }).error, /Forschungsstation, Ausbau/)
        s = Object.assign({}, s, { base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { forschung: row }) }) })
        const view = basis.researchView(s).branches.find(each => each.id === one.branch).projects.find(each => each.id === one.id), begun = must(s, view.action), cost = basis.projectCost(s.base, one)
        assert.ok(view.can && view.state === "offen" && begun.state.base.research.active.left === view.days)
        assert.equal(s.goods.money - begun.state.goods.money, cost.money)
        assert.deepEqual(view.cost.lines.map(line => line.need), [cost.money].concat(MATS.filter(id => cost.mats[id]).map(id => cost.mats[id])))
        assert.match(act(begun.state, { type: "basis.forschen", id: one.id }).error, /gerade gearbeitet/)
        const other = PROJECTS.find(each => each.id !== one.id && !dbasis.isDone(s.base, each.id))
        if (other) assert.match(act(begun.state, { type: "basis.forschen", id: other.id }).error, /Zuerst muss/)
        assert.equal(basis.researchView(begun.state).active.id, one.id)
        s = begun.state
        // An outing that is too short does not count
        assert.equal(night(s, bal.DAY_STEPS - 1).state.base.research.active.left, view.days)
        for (let i = 1; i <= view.days; i++) { const r = night(s); s = r.state; days++; assert.equal(dbasis.isDone(s.base, one.id), i === view.days, one.id); const kinds = r.items.map(each => each.kind); assert.ok(kinds.includes(i === view.days ? "forschung" : "forschungstag")); if (i === view.days) assert.equal(kinds.filter(kind => kind === "bauplan").length, one.plans.length) }
        for (const plan of one.plans) assert.ok(s.base.known.includes(plan))
        assert.equal(basis.checkBase(s.base), "")
        assert.match(act(s, { type: "basis.forschen", id: one.id }).error, /abgeschlossen/)
    }
    assert.equal(s.base.research.done.length, 30)
    assert.ok(days >= 60, String(days))
    const view = basis.researchView(s)
    assert.ok(view.done === 30 && view.total === 30 && view.branches.every(branch => branch.done === 10 && branch.projects.every(one => one.state === "fertig" && !one.can)))
    for (const one of PROJECTS) for (const need of one.need) { const r = act(start(3, each => { wealthy(each); each.base.rooms.forschung = 5; each.base.research.done = before(one.id).filter(id => id !== need) }), { type: "basis.forschen", id: one.id }); assert.ok(!r.ok && r.error.includes(dforsch.project(need).name), one.id + " ohne " + need) }
})

test("Forschung: Intelligenz und Ausbau verkürzen, «Nachtschicht» zählt doppelt", () => {
    const one = PROJECTS.find(each => each.row === 5), at = (lab, mind) => basis.projectDays({ base: Object.assign(dbasis.newBase(), { rooms: { forschung: lab } }), hero: { attrs: { in: mind } } }, one)
    assert.deepEqual([at(3, 4), at(3, 8), at(3, 13), at(5, 13)], [5, 4, 3, 2])
    for (const [rank, least, most] of [[0, 5, 5], [1, 3, 4.4], [2, 3, 3]]) {
        let sum = 0
        for (let seed = 1; seed <= 60; seed++) { let s = start(seed, each => { each.base.rooms.forschung = 5; each.base.research.active = { id: one.id, left: 5 }; if (rank) each.hero.talents.te_nacht = rank }), n = 0; while (s.base.research.active) { s = night(s).state; n++ } sum += n }
        assert.ok(sum / 60 >= least && sum / 60 <= most, rank + ": " + sum / 60)
    }
})

// One state with and one without the project, otherwise identical
function pair(id, change) {
    const make = done => start(31, s => { wealthy(s); s.hero.level = 40; s.world.zone = 4; for (const one of ROOMS) s.base.rooms[one.id] = 5; if (change) change(s); s.base.research.done = done; s.base.known = dplan.PLANS.map(one => one.id) })
    return [freeze(make(before(id))), freeze(make(before(id).concat([id])))]
}
const costWorth = cost => cost.money + Object.keys(cost.mats).reduce((n, id) => n + cost.mats[id] * dausr.mat(id).value, 0)
const cheaperBy = (now, old, n, what) => assert.ok(Math.abs(costWorth(now) / costWorth(old) - (1 - n / 100)) < 0.035, what + ": " + costWorth(now) / costWorth(old))
const fight = s => { const d = thaw(s); kampf.startBattle(d, { enemies: [{ id: "pluenderer", lv: 40 }], region: "rosthain", ground: "strasse" }, []); return d.battle }
const heldWeapon = base => s => { s.hero.equip.prim = Object.assign(geg.makeWeapon({ rng: 1, nextId: 7777 }, { base, lv: 30, rar: 1 }), { aff: [] }); s.hero.active = "prim" }
// Character stats: measured where they take effect
const STAT_AT = {
    acc: (a, b, n) => { const x = fight(a), y = fight(b); assert.ok(Math.abs(y.kit.weapons.prim.stats.acc - x.kit.weapons.prim.stats.acc - n) < 0.01); const near = battle => { const c = thaw(battle); c.objects = []; c.zones = []; c.units[1].x = c.units[0].x; c.units[1].y = c.units[0].y - 3; return kampf.attackOptions(c)[0].chance }; assert.equal(near(y) - near(x), n) },
    dmg: (a, b) => { const x = fight(a), y = fight(b); for (const slot of ["prim", "nah"]) if (x.kit.weapons[slot]) assert.ok(y.kit.weapons[slot].stats.avg > x.kit.weapons[slot].stats.avg * 1.02, slot) },
    crit: (a, b, n) => assert.ok(Math.abs(fight(b).kit.weapons.prim.stats.crit - fight(a).kit.weapons.prim.stats.crit - n) < 0.01),
    critd: (a, b, n) => assert.ok(Math.abs(fight(b).kit.weapons.prim.stats.critd - fight(a).kit.weapons.prim.stats.critd - n) < 0.01),
    dmg_energie: (a, b, n, id) => { assert.equal(fight(b).kit.weapons.prim.stats.avg, fight(a).kit.weapons.prim.stats.avg); const [c, e] = pair(id, heldWeapon("e_bogen")); const ratio = fight(e).kit.weapons.prim.stats.avg / fight(c).kit.weapons.prim.stats.avg; assert.ok(ratio > 1.02 && ratio < 1.06, String(ratio)) },
    hpp: (a, b, n) => { const ratio = held.hpMaxOf(b) / held.hpMaxOf(a); assert.ok(ratio > 1 + n / 100 * 0.6 && ratio <= 1 + n / 100 + 0.01, String(ratio)); assert.ok(fight(b).units[0].hpMax > fight(a).units[0].hpMax) },
    trag: (a, b, n) => assert.ok(Math.abs(inv.capacity(b).carry - inv.capacity(a).carry - n) < 0.01),
    heil: (a, b, n) => { const x = fight(a), y = fight(b); assert.ok(kern2.heroHeal(y, 0.2) / y.units[0].hpMax > kern2.heroHeal(x, 0.2) / x.units[0].hpMax * (1 + n / 200)) },
    xp: (a, b, n) => { const x = thaw(a), y = thaw(b), old = held.gainXp(x, 1000, []), now = held.gainXp(y, 1000, []); assert.ok(Math.abs(now - old - 10 * n * held.difficultyOf(a).xp) <= 1, old + " → " + now) },
    sicht: (a, b, n) => { assert.equal(weg.senseOf(b, held.heroStats(b).all) - weg.senseOf(a, held.heroStats(a).all), n); const law = weg.laws(a, "rosthain", 1, null); assert.ok(weg.sightOf(b, held.heroStats(b).all, law) >= weg.sightOf(a, held.heroStats(a).all, law)) },
    fund: (a, b) => { let more = 0; for (let seed = 1; seed <= 3000; seed++) { const wish = { region: "rosthain", lv: 30, stage: 1 }, roll = s => beute.rankOfItem(beute.lootItem(Object.assign({}, s, { rng: seed * 7919, nextId: 1, world: { regions: {}, zone: 0, flags: {} } }), wish)), x = roll(a), y = roll(b); assert.ok(y >= x); if (y > x) more++ } assert.ok(more > 10, String(more)) }
}
for (const id of ["gift", "strahl", "energie"]) STAT_AT["res_" + id] = (a, b, n) => { assert.equal(Math.round((fight(b).units[0].res[id] - fight(a).units[0].res[id]) * 10) / 10, n); assert.equal(held.heroStats(b).res[id], fight(b).units[0].res[id]) }
const DEAR = { w: Object.assign(geg.makeWeapon({ rng: 4, nextId: 6001 }, { base: "g_steppe", lv: 30, rar: 3 }), { dur: 0 }), g: Object.assign(geg.makeGear({ rng: 4, nextId: 6002 }, { base: "t_platten", lv: 30, rar: 3 }), { dur: 0 }), m: geg.makeMod({ rng: 4, nextId: 6003 }, { base: "o_fern", q: 3 }) }
const visits = (s, id) => { let n = 0; for (let day = 1; day <= 200; day++) if (handel.visitOf(Object.assign({}, s, { day }), id).here) n++; return n }
const PERK_AT = {
    ammo: (a, b) => { const make = { type: "werk.mittel", id: "lang", n: 3 }; assert.match(act(a, make).error, /Patronenpresse/); const r = must(b, make); assert.equal(r.state.goods.ammo.lang - b.goods.ammo.lang, 3 * werk.ammoYield(b.base, "lang")) },
    ammoMore: (a, b, n) => { const got = s => { const r = must(s, { type: "werk.mittel", id: "kurz" }); return r.state.goods.ammo.kurz - s.goods.ammo.kurz }; assert.equal(got(b), Math.round(got(a) * (1 + n / 100))) },
    repair: (a, b, n) => { const all = {}; assert.equal(werk.repairCut(b, all) - werk.repairCut(a, all), n); assert.ok(werk.repairCost(DEAR.w, werk.repairCut(b, all)).money < werk.repairCost(DEAR.w, werk.repairCut(a, all)).money) },
    salvage: (a, b, n) => { assert.ok(Math.abs(werk.salvageShare(b, {}) - werk.salvageShare(a, {}) - bal.SALVAGE.base * n / 100) < 1e-9); assert.ok(costWorth({ money: 0, mats: werk.salvageOf(b, DEAR.g, {}).mats }) > costWorth({ money: 0, mats: werk.salvageOf(a, DEAR.g, {}).mats })) },
    raise: (a, b, n) => cheaperBy(werk.raiseCost(b.base, DEAR.w, 3), werk.raiseCost(a.base, DEAR.w, 3), n, "Heben"), weapon: (a, b, n) => { cheaperBy(werk.craftCost(b.base, DEAR.w), werk.craftCost(a.base, DEAR.w), n, "Waffen"); assert.deepEqual(werk.craftCost(b.base, DEAR.g), werk.craftCost(a.base, DEAR.g)) },
    gear: (a, b, n) => { cheaperBy(werk.craftCost(b.base, DEAR.g), werk.craftCost(a.base, DEAR.g), n, "Kleidung"); assert.deepEqual(werk.craftCost(b.base, DEAR.w), werk.craftCost(a.base, DEAR.w)) }, mod: (a, b, n) => { cheaperBy(werk.craftCost(b.base, DEAR.m), werk.craftCost(a.base, DEAR.m), n, "Module"); cheaperBy(werk.fuseCost(b.base, DEAR.m), werk.fuseCost(a.base, DEAR.m), n, "Verbinden") },
    refine: (a, b, n) => { const fixed = { money: 0, mats: bal.CRAFT.refineMats }, part = base => costWorth(werk.refineCost(base, DEAR.w)) - costWorth(fixed); assert.ok(Math.abs(part(b.base) / part(a.base) - (1 - n / 100)) < 0.035) },
    med: (a, b, n) => { const sum = base => Object.keys(bal.MED_AT).reduce((k, id) => k + costWorth(werk.useCost(base, id)), 0); assert.ok(sum(b.base) < sum(a.base) * (1 - n / 200)); assert.deepEqual(werk.useCost(b.base, "splitter"), werk.useCost(a.base, "splitter")) },
    craftLv: (a, b, n) => { const lv = s => must(s, { type: "werk.waffe", base: "p_kurz", rar: 0 }).items[0].item.lv; assert.equal(lv(b) - lv(a), n) },
    reroll: (a, b, n) => {
        const item = geg.makeWeapon({ rng: 8, nextId: 6100 }, { base: "g_steppe", lv: 20, rar: 3 }), shares = s => { const out = []; for (let i = 0; i < 160; i++) { const r = kern.perform(TABLE, Object.assign({}, s, { rng: i * 7907, stash: { items: [item], loadouts: [null, null, null] } }), { type: "werk.zusatz", id: 6100, at: 1 }); assert.ok(r.ok, r.error); const got = r.state.stash.items[0].aff[1], rule = dbesond.AFFIXES.find(one => one.id === got[0]), good = werte.isGood(rule.stat, 1); if (rule.hi > rule.lo) out.push((good ? got[1] - rule.lo : rule.hi - got[1]) / (rule.hi - rule.lo)) } return out }
        assert.ok(Math.min(...shares(a)) < 0.2 && Math.min(...shares(b)) >= 1 - n / 100 - 0.02 && Math.max(...shares(b)) > 0.95, "Bereich")
    },
    heal: (a, b, n) => { const at = s => { const x = Object.assign({}, s, { hero: Object.assign({}, s.hero, { hp: 1 }), base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { kranken: 1 }) }) }); return night(x).state.hero.hp / held.hpMaxOf(s) }; assert.ok(Math.abs(at(b) - at(a) - n / 100) < 0.02) },
    rest: (a, b, n) => { const paid = s => { const x = Object.assign({}, s, { hero: Object.assign({}, s.hero, { hp: 1 }) }); return s.goods.uses.ration - must(x, { type: "basis.ruhen" }).state.goods.uses.ration }; assert.equal(paid(a) - paid(b), n) },
    rad: (a, b, n) => { const left = s => night(Object.assign({}, s, { hero: Object.assign({}, s.hero, { rad: 100 }), base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { wasser: 1 }) }) })).state.hero.rad; assert.equal(left(a) - left(b), n) },
    stock: (a, b, n) => { for (const id of ["oda", "jarek", "ilke", "brack", "fenna"]) { const x = handel.tableOf(a, id), y = handel.tableOf(b, id); assert.equal(y.made.length - x.made.length, n, id); assert.ok(y.stock.length >= x.stock.length) } },
    store: (a, b, n) => assert.equal(inv.capacity(b).max - inv.capacity(a).max, n), power: (a, b, n) => assert.equal(dbasis.powerMade(b.base) - dbasis.powerMade(a.base), n),
    trade: (a, b, n) => { assert.equal(handel.priceTerms(b, "oda").total - handel.priceTerms(a, "oda").total, n); const price = (s, i) => handel.traderView(s, "oda").offers[i].money; assert.ok(price(b, 1) < price(a, 1)); assert.ok(handel.sellPrice("oda", handel.priceTerms(b, "oda"), DEAR.g, 1) >= handel.sellPrice("oda", handel.priceTerms(a, "oda"), DEAR.g, 1)) },
    visits: (a, b) => { for (const id of ["moos", "stille"]) assert.ok(visits(b, id) === 200 && visits(a, id) >= 95 && visits(a, id) <= 105, id + " " + visits(a, id)) }
}
test("Forschung: jede einzelne Wirkung nachgemessen, dort, wo sie ausgewertet wird", () => {
    const seen = new Set()
    for (const one of PROJECTS) {
        const [a, b] = pair(one.id, heldWeapon("g_steppe")), sa = held.heroStats(a).all, sb = held.heroStats(b).all, stats = one.stats || {}
        for (const key of new Set(Object.keys(sa).concat(Object.keys(sb)))) assert.ok(Math.abs((sb[key] || 0) - (sa[key] || 0) - (stats[key] || 0)) < 0.051, one.id + " " + key)
        for (const key of Object.keys(stats)) { assert.ok(STAT_AT[key], "Keine Messung für " + key); STAT_AT[key](a, b, stats[key], one.id); seen.add(key) }
        for (const key of Object.keys(one.perks || {})) { assert.ok(PERK_AT[key], "Keine Messung für " + key); PERK_AT[key](a, b, one.perks[key]); seen.add(key); assert.ok(["ammo", "visits"].includes(key) || dforsch.effectLines(one).some(line => line.includes(String(one.perks[key]))), one.id + " nennt die Zahl nicht") }
        const day = one.day || {}, x = night(a).state, y = night(b).state
        for (const part of ["mats", "uses", "ammo"]) for (const id of new Set(Object.keys(x.goods[part]).concat(Object.keys(y.goods[part])))) assert.equal((y.goods[part][id] || 0) - (x.goods[part][id] || 0), day[part] && day[part][id] || 0, one.id + " " + id)
        // Additions from research are listed in the room they concern
        const extra = [].concat(...ROOMS.map(room => basis.roomView(b, room.id).extra))
        const shown = ["store", "heal", "med", "rad", "power", "stock", "trade", "salvage", "mod", "repair", "raise"].filter(key => one.perks && one.perks[key])
        for (const key of shown) assert.ok(extra.some(line => line.includes("«" + one.name + "»") && line.includes(String(one.perks[key]))), one.id + " fehlt im Raum")
    }
    assert.ok(seen.size >= 30, String(seen.size))
})

// ---- End of day

test("Tagesabschluss: Lieferung, Heilung, Strahlung und Meldung stimmen überein, kurze Ausflüge bringen nichts", () => {
    for (let seed = 1; seed <= 120; seed++) {
        const s = freeze(anywhere(seed)), r = night(s), after = r.state, note = r.items.find(one => one.kind === "lieferung"), day = dbasis.dayYield(s.base), last = after.base.yield, max = held.hpMaxOf(after)
        assert.equal(after.goods.money - s.goods.money, day.money)
        for (const part of ["mats", "ammo", "uses"]) for (const id of new Set(Object.keys(after.goods[part]).concat(Object.keys(day[part])))) assert.equal((after.goods[part][id] || 0) - (s.goods[part][id] || 0), day[part][id] || 0)
        assert.deepEqual([last.money, last.mats, last.ammo, last.uses, last.day, last.short], [day.money, day.mats, day.ammo, day.uses, s.day, false])
        assert.ok(after.hero.hp <= max && after.hero.hp >= Math.min(s.hero.hp, max) && after.hero.rad >= 0 && after.hero.rad <= s.hero.rad)
        assert.equal(note.hp, last.hp)
        assert.equal(Math.round((s.hero.rad - after.hero.rad) * 10), Math.round(last.rad * 10))
        assert.equal(basis.checkBase(after.base), "")
        const view = basis.baseView(after)
        assert.ok(view.last.day === s.day && view.last.text)
        // Fully upgraded and with "Clean seams" it is 100 %: fully healthy, even if radiation raises the maximum. Without them something is missing
        const wardOf = done => night(Object.assign({}, s, { hero: Object.assign({}, s.hero, { hp: 1 }), base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { kranken: 5 }), research: { done, active: null } }) })).state
        const ward = wardOf(["l_naht"]), bare = wardOf([])
        assert.equal(ward.hero.hp, held.hpMaxOf(ward))
        assert.ok(bare.hero.hp < held.hpMaxOf(bare))
        const short = night(s, bal.DAY_STEPS - 1)
        assert.deepEqual(short.state.goods, s.goods)
        assert.deepEqual(short.state.hero, s.hero)
        assert.deepEqual(short.state.base.research, s.base.research)
        assert.ok(short.state.base.yield.short && basis.baseView(short.state).last.text.includes("kurz"))
        // Whoever turns back on the way gets their share of the distance and never more than at the destination. Stew is rounded up
        const way = steps => night(Object.assign({}, s, { trip: { steps, layers: [1, 2, 3, 4, 5, 6, 7], items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} } } })).state.base.yield
        for (const steps of [3, 4, 5, 6, 7]) {
            const some = way(steps)
            assert.equal(some.part, steps < 7)
            assert.equal(some.money, Math.round(day.money * steps / 7))
            for (const part of ["mats", "ammo", "uses"]) for (const id of Object.keys(day[part])) assert.equal(some[part][id] || 0, id === "ration" ? Math.ceil(day[part][id] * steps / 7) : Math.round(day[part][id] * steps / 7))
        }
        // Unless stated, the current expedition counts
        const trip = night(Object.assign({}, s, { trip: { steps: 1, items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} } } }))
        assert.ok(trip.state.base.yield.short)
    }
})

test("Ausruhen: Vorschau gleich Ergebnis, «Krankenwache» wirkt, unmöglich ohne Bedarf oder Eintopf", () => {
    let ok = 0, no = 0
    for (let seed = 1; seed <= 150; seed++) {
        const s = freeze(anywhere(seed)), view = tidy(basis.restView(s), "restView"), r = act(s, view.action)
        assert.equal(r.ok, view.can)
        if (!r.ok) { no++; assert.equal(r.error, view.reason); continue }
        ok++
        assert.equal(r.state.hero.hp - s.hero.hp, view.hp)
        assert.equal(s.hero.rad - r.state.hero.rad, view.rad)
        assert.equal(s.goods.uses.ration - (r.state.goods.uses.ration || 0), view.cost)
        assert.equal(r.state.day, s.day)
        assert.equal(r.state.base, s.base)
    }
    assert.ok(ok > 60 && no >= 5, ok + " " + no)
    const rest = rank => must(start(1, s => { s.hero.rad = 90; if (rank) s.hero.talents.me_bett = rank }), { type: "basis.ruhen" }).items[0].rad
    assert.deepEqual([rest(1) - rest(0), rest(2) - rest(0)], [12, 25])
    const well = start(1)
    assert.match(act(well, { type: "basis.ruhen" }).error, /Ruhe bringt nichts/)
})

// ---- Trader over many days

test("Händler: 200 Tage mit Käufen und Verkäufen, der Tisch bleibt während eines Besuchs und ist danach neu", () => {
    for (const [seed, lv, stage] of [[41, 3, 0], [43, 24, 2], [44, 40, 4]]) {
        let s = start(seed, one => { wealthy(one); one.hero.level = lv; one.base.rooms.handel = stage; one.world.flags.stille = 1; one.base.rooms.lager = 5 }), last = {}, seen = {}, fresh = 0
        const d = { rng: seed }
        for (let day = 1; day <= 200; day++) {
            s = Object.assign({}, s, { day })
            const hs = held.heroStats(s)
            for (const id of TRADER_IDS) {
                const visit = handel.visitOf(s, id), old = last[id]
                if (!visit.here) { if (day <= 30) assert.equal(handel.traderView(s, id).offers.length, 0); continue }
                seen[id] = (seen[id] || 0) + 1
                const table = handel.tableOf(s, id, hs)
                if (old && old.day === visit.day) { assert.equal(table.money, old.money); const goods = list => list.filter(one => !one.plan); assert.deepEqual(goods(table.stock).slice(0, goods(old.stock).length), goods(old.stock)); if (old.known === s.base.known.length) assert.deepEqual(table.stock.slice(0, old.stock.length), old.stock); else assert.ok(s.trade[id] && s.trade[id].day === visit.day || table.stock.every(one => !one.plan || !s.base.known.includes(one.plan))); assert.deepEqual(table.back, old.back) } else { fresh++; assert.equal(table.money, handel.purseMax(s, id, hs)); assert.equal(table.back.length, 0); if (old) assert.equal(table.sum, old.sum) }
                if (kern.chance(d, 30)) {
                    const at = kern.whole(d, 0, table.stock.length - 1), buy = kern.perform(TABLE, s, { type: "handel.kaufen", trader: id, at })
                    if (buy.ok) s = buy.state
                    const sale = kern.perform(TABLE, s, { type: "handel.verkaufen", trader: id, mat: "stahl", n: 5, accept: true })
                    if (sale.ok) s = sale.state
                    assert.equal(handel.checkTrade(s.trade), "")
                }
                last[id] = Object.assign({ known: s.base.known.length }, handel.tableOf(s, id, hs))
            }
            if (s.stash.items.length > 200) s = Object.assign({}, s, { stash: { items: [], loadouts: [null, null, null] } })
        }
        assert.equal(seen.oda, 200)
        for (const id of ["jarek", "ilke", "brack", "fenna"]) assert.ok(stage >= bal.TRADER_RATE[id].station ? seen[id] === 200 : seen[id] >= 55 && seen[id] <= 80, id + " " + seen[id] + " auf Stufe " + stage)
        for (const id of ["moos", "stille"]) assert.ok(seen[id] >= 95 && seen[id] <= 105, id + " " + seen[id])
        assert.ok(fresh > 200)
        assert.equal(handel.checkTrade(thaw(s.trade)), "")
    }
})

// ---- Preview equals result in the workshop

const ids = rows => rows.map(one => one.id)
test("Forschung und Ausbau: die Ansicht sagt genau voraus, was geht, über viele Zustände", () => {
    let ok = 0, no = 0
    for (let seed = 1; seed <= 70; seed++) {
        const s = freeze(anywhere(seed)), research = tidy(basis.researchView(s), "researchView")
        for (const branch of research.branches) for (const one of branch.projects) {
            const r = act(s, one.action)
            assert.equal(r.ok, one.can, one.id)
            if (!r.ok) { no++; assert.equal(r.error, one.reason) } else { ok++; assert.equal(r.state.base.research.active.left, one.days); assert.equal(s.goods.money - r.state.goods.money, one.cost.lines[0].need) }
            assert.ok(["fertig", "laeuft", "offen", "teuer", "zu"].includes(one.state) && (!one.can || one.state === "offen"))
        }
        const base = tidy(basis.baseView(s), "baseView")
        for (const room of base.rooms) {
            const view = tidy(basis.roomView(s, room.id), "roomView"), r = act(s, { type: "basis.ausbauen", room: room.id })
            assert.equal(r.ok, room.state === "bereit", room.id)
            assert.equal(r.ok ? "" : r.error, room.reason)
            assert.equal(view.stage, room.stage)
            if (view.upgrade) { assert.equal(view.upgrade.can, r.ok); assert.equal(view.upgrade.needs.every(need => need.ok) ? "sparen" : "gesperrt", r.ok ? "sparen" : room.state); assert.equal(view.upgrade.cost.lines.every(line => line.ok), view.upgrade.cost.ok) }
            if (r.ok) ok++; else no++
        }
        assert.equal(base.power.used, dbasis.powerUsed(s.base))
        assert.equal(base.store.used, s.stash.items.length)
    }
    assert.ok(ok > 60 && no > 1500, ok + " " + no)
})

test("Was als Nächstes lohnt: höchstens fünf Vorschläge, jeder führt an einen Ort, an dem es wirklich geht", () => {
    const kinds = {}
    let empty = 0
    for (let seed = 1; seed <= 160; seed++) {
        const s = freeze(anywhere(seed)), list = basis.baseView(s).next
        assert.ok(list.length <= 5)
        if (!list.length) empty++
        assert.equal(new Set(ids(list)).size, list.length)
        for (const one of list) {
            kinds[one.kind] = (kinds[one.kind] || 0) + 1
            assert.ok(one.title && one.text.endsWith(".") && one.share >= 0 && one.share <= 1 && ["raum", "talente", "charakter", "haendler"].includes(one.go.page), JSON.stringify(one))
            if (one.go.room) { const view = basis.roomView(s, one.go.room); assert.ok(view); if (one.go.duty) assert.ok(view.duties.some(duty => duty.id === one.go.duty), one.go.room + " kennt " + one.go.duty + " nicht") }
            if (one.go.page === "haendler") assert.ok(handel.traderView(s, one.go.trader).open)
            if (one.kind === "ausbau") assert.equal(act(s, { type: "basis.ausbauen", room: one.go.room }).ok, one.ready)
            if (one.kind === "forschung") assert.ok(basis.researchView(s).branches.some(branch => branch.projects.some(each => each.can)))
            if (one.kind === "verbinden") assert.ok(werk.fuseView(s).groups[0].can)
            if (one.action) assert.ok(act(s, one.action).ok, one.id)
        }
    }
    assert.ok(empty < 8 && ["ausbau", "charakter", "ruhen", "reparieren", "forschung", "verbinden"].every(kind => kinds[kind] > 3), JSON.stringify(kinds))
    // Right at the start the forge or something equally attainable is in the list
    const first = basis.baseView(start(1)).next
    assert.ok(first.some(one => one.kind === "ausbau"))
})

const fixedLines = view => view.lines.filter(line => !["armor0", "dmg"].includes(line.id)).map(line => line.id)
test("Herstellen: Kosten, Stufe, feste Werte und Zusätze stehen vorher fest, der Rest steht in der Liste", () => {
    let ok = 0, no = 0, random = 0
    for (let seed = 1; seed <= 60; seed++) {
        const s = freeze(anywhere(seed)), d = { rng: seed * 31 }
        for (const kind of ["w", "g", "m"]) {
            const base = kern.pick(d, dplan.makeable(kind)).id, wish = { kind, base, rar: kern.whole(d, 0, 4), q: kern.whole(d, 1, 5) }, view = tidy(werk.recipeView(s, wish), "recipeView"), r = act(s, view.action)
            assert.equal(r.ok, view.can, base + " " + r.error)
            if (!r.ok) { no++; assert.equal(r.error, view.reason); continue }
            ok++
            const item = r.items[0].item, made = geg.itemView(item, held.heroStats(s).all)
            assert.equal(geg.checkItem(item), "")
            for (const line of view.cost.lines) { const paid = line.id === "marken" ? s.goods.money - r.state.goods.money : s.goods.mats[line.id] - (r.state.goods.mats[line.id] || 0); assert.equal(paid, line.need) }
            if (kind === "m") { assert.deepEqual(made.lines, view.result.view.lines); assert.equal(item.q, wish.q); continue }
            assert.ok(item.lv === view.lv && item.rar === wish.rar && item.aff.length === RARITIES[wish.rar].affixes)
            for (const each of item.aff) { random++; assert.ok(view.result.random.some(one => one.id === each[0]), "Zusatz nicht angekündigt: " + each[0]) }
            if (!item.aff.length) assert.deepEqual(made.lines, view.result.view.lines)
        }
        for (const [kind, base] of [["use", kern.pick(d, Object.keys(bal.USE_CRAFT))], ["ammo", kern.pick(d, Object.keys(bal.AMMO_CRAFT))]]) {
            const view = tidy(werk.recipeView(s, { kind, base, n: kern.whole(d, 1, 6) }), "recipeView"), r = act(s, view.action), part = kind === "use" ? "uses" : "ammo"
            assert.equal(r.ok, view.can)
            if (!r.ok) { assert.equal(r.error, view.reason); no++; continue }
            ok++
            assert.equal(number(view.result.title), r.state.goods[part][base] - (s.goods[part][base] || 0))
            assert.ok(act(s, Object.assign({}, view.action, { n: view.most })).ok && (view.most === bal.CRAFT_BATCH || !act(s, Object.assign({}, view.action, { n: view.most + 1 })).ok))
        }
        for (const kind of ["w", "g", "m", "use", "ammo"]) {
            const list = tidy(werk.recipesView(s, { kind }), "recipesView")
            assert.equal(list.ready, list.rows.filter(one => one.state === "bereit").length)
            for (const one of list.rows.slice(0, 6)) { const view = werk.recipeView(s, { kind, base: one.base }), full = s.stash.items.length >= dbasis.storeSize(s.base); assert.ok(one.state === "bereit" ? view.can || full : !view.can, one.base + " " + one.state) }
        }
    }
    assert.ok(ok > 60 && no > 60 && random > 10, [ok, no, random].join(" "))
    assert.equal(werk.recipeView(start(1), { kind: "w", base: "gibt es nicht" }), null)
    for (const action of [{ type: "werk.waffe", base: "constructor" }, { type: "werk.waffe" }, { type: "werk.modul", base: "o_rot" }, { type: "werk.modul", base: "o_rot", q: 1.5 }, { type: "werk.teil", base: "p_kurz", rar: 9 }, { type: "werk.mittel", id: "toString" }, { type: "werk.mittel", id: "binde", n: 0 }]) assert.ok(!act(start(1, one => { wealthy(one); for (const room of ROOMS) one.base.rooms[room.id] = 5 }), action).ok, JSON.stringify(action))
})

test("Schmiede: Heben, Zusatz, Seltenheit, Reparatur und Zerlegen tun genau, was die Ansicht zeigt", () => {
    const seen = { raise: 0, reroll: 0, refine: 0, repair: 0, salvage: 0, no: 0 }
    const pays = (s, r, cost) => { for (const line of cost.lines) assert.equal(line.id === "marken" ? s.goods.money - r.state.goods.money : s.goods.mats[line.id] - (r.state.goods.mats[line.id] || 0), line.need, line.id) }
    const same = (s, step) => { const r = act(s, step.action); assert.equal(r.ok, step.can, step.action.type + " " + r.error + " / " + step.reason); if (!r.ok) { seen.no++; assert.equal(r.error, step.reason) } return r }
    for (let seed = 1; seed <= 60; seed++) {
        const s = freeze(anywhere(seed)), d = { rng: seed * 17 }, all = held.heroStats(s).all, pool = s.stash.items.concat(dausr.EQUIP.map(slot => s.hero.equip[slot]).filter(one => one))
        for (let i = 0; i < 5; i++) {
            const item = kern.pick(d, pool), view = tidy(werk.forgeView(s, item.id), "forgeView"), find = state => werk.placeOf(state, item.id).item
            assert.equal(view.worn, werk.placeOf(s, item.id).worn)
            for (const one of view.raise) { const r = same(s, one); if (r.ok) { seen.raise++; pays(s, r, one.cost); const next = find(r.state); assert.equal(next.lv, one.lv); assert.equal(next.up, view.up + one.n); assert.deepEqual(geg.compareItems(next, item, all).filter(row => row.better !== 0), one.rows); assert.ok(one.rows.length > 0, "Heben ändert nichts: " + item.base) } else if (one.n > 1) seen.steps = (seen.steps || 0) + 1 }
            if (view.reroll) for (const one of view.reroll.slots) { const r = same(s, one); if (r.ok) { seen.reroll++; pays(s, r, one.cost); const next = find(r.state), got = geg.itemView(next, all).affixes[one.at]; assert.notEqual(next.aff[one.at][0], item.aff[one.at][0]); const said = view.reroll.random.find(each => each.id === got.id); assert.ok(said, got.id); inRange(got.text, said.text); next.aff.forEach((aff, k) => { if (k !== one.at) assert.deepEqual(aff, item.aff[k]) }) } }
            if (view.refine.action) { const r = same(s, view.refine); if (r.ok) { seen.refine++; pays(s, r, view.refine.cost); const next = find(r.state); assert.ok(next.rar === item.rar + 1 && next.rar === view.refine.to.id && next.refined && next.aff.length === view.refine.to.affixes); for (const aff of next.aff.slice(item.aff.length)) assert.ok(view.refine.random.some(one => one.id === aff[0])); if (next.leg && !item.leg) assert.ok(view.refine.legends.some(one => one.id === next.leg)) } } else assert.ok(view.refine.reason)
            if (view.repair) { const r = same(s, view.repair); if (r.ok) { seen.repair++; pays(s, r, view.repair.cost); assert.equal(find(r.state).dur, geg.durMaxOf(item)) } }
            const r = act(s, view.salvage.action)
            assert.equal(r.ok, view.salvage.can, item.base + " " + r.error + " / " + view.salvage.reason)
            if (r.ok) { seen.salvage++; for (const one of view.salvage.mats) assert.equal(r.state.goods.mats[one.id] - (s.goods.mats[one.id] || 0), one.n); assert.ok(!werk.placeOf(r.state, item.id)) }
        }
        const fuse = tidy(werk.fuseView(s), "fuseView")
        assert.equal(fuse.ready, werk.fuseHint(s).n)
        for (const group of fuse.groups) { const r = act(s, { type: "werk.verbinden", ids: group.ids }); assert.equal(r.ok, group.can, group.title + " " + r.error); if (r.ok) { pays(s, r, group.cost); assert.ok(r.items[0].item.q === group.to.q && geg.modText(r.items[0].item) === group.to.text) } }
        const fix = tidy(werk.repairView(s), "repairView"), short = werk.wornRepair(s)
        assert.deepEqual([short.n, short.money, short.can], [fix.worn.rows.length, fix.worn.money, fix.worn.can])
        for (const [group, alles] of [[fix.worn, true], [fix.store, "lager"]]) { const r = act(s, { type: "werk.reparieren", alles }); assert.equal(r.ok, group.can, r.error); if (r.ok) assert.equal(s.goods.money - r.state.goods.money, group.money) }
        const rags = werk.clutterOf(s), view = tidy(werk.salvageView(s, rags), "salvageView")
        if (rags.length) { const r = act(s, { type: "werk.zerlegen", ids: rags }); assert.equal(r.ok, view.can); if (r.ok) for (const one of view.mats) assert.equal(r.state.goods.mats[one.id] - (s.goods.mats[one.id] || 0), one.n) } else assert.ok(!view.can)
        for (const id of rags) { const item = s.stash.items.find(one => one.id === id); assert.ok(!item.fav && (item.k === "m" ? item.q <= 2 : item.rar <= 1)) }
    }
    assert.ok(seen.raise > 20 && seen.reroll > 8 && seen.refine > 3 && seen.repair > 20 && seen.salvage > 60 && seen.no > 200, JSON.stringify(seen))
})
test("Schmiede: niemand bezahlt für eine Stufe, die in der Rundung verschwindet", () => {
    const put = item => start(1, s => { wealthy(s); s.hero.level = 40; s.base.rooms.schmiede = 5; s.stash.items = [item] }), make = (base, rar, lv) => Object.assign(geg.makeGear({ rng: 7, nextId: 600 }, { base, rar, lv }), { aff: [] })
    for (const [base, lv, first] of [["z_kompass", 5, 3], ["z_uhr", 5, 0], ["t_overall", 5, 1]]) {
        const s = put(make(base, 0, lv)), view = werk.forgeView(s, 600), one = act(s, { type: "werk.heben", id: 600 })
        assert.equal(one.ok, first === 1, base + " " + one.error)
        assert.equal(view.raise[0].n, first || 1, base)
        assert.equal(view.raise[0].can, first > 0)
        if (!first) { assert.match(one.error, /ändert an diesem Stück nichts/); assert.equal(view.raise[0].reason, one.error); continue }
        if (first > 1) assert.ok(one.error.includes("Erst " + first + " Stufen"), one.error)
        assert.ok(act(s, view.raise[0].action).ok && view.raise[0].rows.length > 0)
    }
})
// "+6.5 % precision" lies within "+3 to +7 % precision"
function inRange(text, range) {
    const values = t => (t.replace(/−/g, "-").match(/[+±-]?\d+(?:,\d+)?/g) || []).map(one => Number(one.replace(",", ".").replace("±", ""))), got = values(text)[0], ends = values(range)
    assert.ok(got >= Math.min(...ends.slice(0, 2)) - 0.051 && got <= Math.max(...ends.slice(0, 2)) + 0.051, text + " ausserhalb von " + range)
}

test("Unterwegs und im Kampf ist die Basis zu, jede Ansicht hält trotzdem", () => {
    const s = anywhere(77), trip = freeze(Object.assign({}, s, { trip: { steps: 4, items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} } } })), battle = freeze(Object.assign({}, s, { battle: { result: null } })), item = s.stash.items.find(one => one.k === "w")
    const all = Object.keys(basis.ACTIONS).concat(Object.keys(werk.ACTIONS), Object.keys(handel.ACTIONS))
    for (const type of all) for (const [state, pattern] of [[trip, /Basis/], [battle, /Kampf/]]) { const r = act(state, { type, room: "lager", id: item.id, ids: [item.id], trader: "oda", at: 0, base: "p_kurz", q: 1, rar: 0 }); assert.ok(!r.ok && pattern.test(r.error), type + " " + r.error) }
    for (const state of [trip, battle]) {
        const base = tidy(basis.baseView(state), "baseView")
        assert.ok(!base.rest.can && basis.researchView(state).branches.every(branch => branch.projects.every(one => !one.can)))
        for (const one of ROOMS) { const view = tidy(basis.roomView(state, one.id), "roomView"); assert.ok(!view.upgrade || !view.upgrade.can) }
        const forge = werk.forgeView(state, item.id)
        assert.ok(!forge.salvage.can && forge.raise.every(one => !one.can) && !werk.recipeView(state, { kind: "m", base: "o_rot", q: 1 }).can)
    }
})

test("Unsinn als Eingabe: keine Ansicht wirft, keine Aktion greift, Ansicht und Aktion nennen denselben Grund", () => {
    const s = freeze(start(6, one => { wealthy(one); one.hero.level = 30; for (const room of ROOMS) one.base.rooms[room.id] = 5; one.base.research.done = PROJECTS.map(each => each.id); one.stash.items = anywhere(6).stash.items; one.goods.mats.stahl = 7 })), junk = ["gibtsnicht", "constructor", "__proto__", "toString", "", undefined, null, 7.5, -1, true, {}, []]
    const same = (view, action) => { const r = act(s, action); assert.equal(r.ok, view.can, JSON.stringify(action) + " " + r.error + " / " + view.reason); if (!r.ok) assert.equal(r.error, view.reason) }
    for (const bad of junk) {
        for (const view of [basis.roomView(s, bad), werk.forgeView(s, bad), handel.traderView(s, bad), handel.offerView(s, bad, 0), handel.offerView(s, "oda", bad), handel.sellView(s, bad)].concat(["w", "g", "m", "use", "ammo", bad].map(kind => werk.recipeView(s, { kind, base: bad })))) assert.equal(view, null, String(bad))
        tidy(handel.sellQuote(s, bad, { ids: [1] }), "sellQuote")
        for (const wish of [{ ids: [bad] }, { mat: bad, n: 1 }, { use: bad }, { ammo: bad }, { mat: "stahl", n: bad }]) if (!(wish.n === undefined && wish.mat === "stahl")) { const view = handel.sellQuote(s, "oda", wish); tidy(Object.assign({}, view, { action: null }), "sellQuote"); assert.ok(!view.can, JSON.stringify(wish)); same(view, view.action) }
        same(tidy(werk.salvageView(s, [bad]), "salvageView"), { type: "werk.zerlegen", ids: [bad] })
        for (const action of [{ type: "werk.waffe", base: bad }, { type: "werk.teil", base: bad }, { type: "werk.modul", base: bad, q: 1 }, { type: "werk.mittel", id: bad }, { type: "werk.mittel", id: "binde", n: bad }, { type: "werk.heben", id: bad }, { type: "werk.zusatz", id: bad, at: 0 }, { type: "werk.seltenheit", id: bad }, { type: "werk.reparieren", id: bad }, { type: "werk.verbinden", ids: [bad, bad, bad] }, { type: "werk.verbinden", ids: bad }, { type: "handel.kaufen", trader: "oda", at: bad }, { type: "handel.kaufen", trader: bad, at: 0 }, { type: "handel.zurueck", trader: "oda", at: bad }, { type: "basis.ausbauen", room: bad }, { type: "basis.forschen", id: bad }]) if (!(action.id === "binde" && bad === undefined)) assert.ok(!act(s, action).ok, JSON.stringify(action))
    }
    same(handel.sellQuote(s, "oda", { mat: "stahl", n: 8 }), { type: "handel.verkaufen", trader: "oda", mat: "stahl", n: 8 })
    same(handel.sellQuote(s, "oda", { mat: "stahl", n: 7 }), { type: "handel.verkaufen", trader: "oda", mat: "stahl", n: 7 })
    const item = s.stash.items.find(one => one.k !== "m"), loved = freeze(Object.assign({}, s, { stash: Object.assign({}, s.stash, { items: s.stash.items.map(one => one === item ? Object.assign({}, one, { fav: true }) : one) }) }))
    for (const view of [handel.sellQuote(loved, "oda", { ids: [item.id] }), werk.salvageView(loved, [item.id]), werk.forgeView(loved, item.id).salvage]) assert.match(view.reason, /Liebling/)
})

// ---- Save check

test("checkBase, checkGoods, checkTrade: gültig nach jedem Verlauf, erkennen Schäden, werfen nie", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const s = anywhere(seed)
        for (const part of [night(s).state, night(s, 1).state, s]) { assert.equal(basis.checkBase(thaw(part.base)), ""); assert.equal(werk.checkGoods(thaw(part.goods)), "") }
    }
    assert.equal(basis.checkBase(dbasis.newBase()), "")
    assert.equal(handel.checkTrade({}), "")
    const whole = start(5, one => { wealthy(one); one.hero.level = 30; one.quests.rep.gilde = 900; one.base.rooms.handel = 5; one.base.rooms.lager = 5; one.world.flags.stille = 1 })
    let s = whole
    for (const id of TRADER_IDS) for (let day = 5; day < 12; day++) { const now = Object.assign({}, s, { day }); if (!handel.visitOf(now, id).here) continue; const a = act(now, { type: "handel.verkaufen", trader: id, mat: "leder", n: 40, accept: true }), b = act(a.ok ? a.state : now, { type: "handel.kaufen", trader: id, at: 0 }); s = b.ok ? b.state : a.ok ? a.state : now; const c = b.ok && b.items[0].item && !(id === "ilke") ? act(s, { type: "handel.verkaufen", trader: id, ids: [b.items[0].item.id], accept: true }) : null; if (c && c.ok) s = c.state; break }
    assert.equal(Object.keys(s.trade).length, 7)
    assert.ok(Object.keys(s.trade).some(id => s.trade[id].back.some(one => one.item)) && s.trade.moos.stock.some(one => one.bundle))
    assert.equal(handel.checkTrade(thaw(s.trade)), "")
    // Targeted damage
    const broken = (value, check, change) => { const copy = thaw(value); change(copy); const reason = check(copy); assert.ok(typeof reason === "string" && reason.length > 5, "Schaden übersehen: " + change) }
    const base = night(anywhere(3)).state.base, lab = Object.assign(thaw(base), { research: { done: ["f_presse", "f_feilen"], active: { id: "f_sieb", left: 2 } } })
    assert.equal(basis.checkBase(lab), "")
    for (const change of [b => { delete b.rooms.lager }, b => { b.rooms.lager = 6 }, b => { b.rooms.lager = 1.5 }, b => { b.rooms.lager = "3" }, b => { b.rooms.keller = 1 }, b => { b.research = null }, b => { b.research.done.push("f_presse") }, b => { b.research.done.push("nichts") }, b => { b.research.active = { id: "f_presse", left: 2 } }, b => { b.research.active.left = 0 }, b => { b.research.active.left = null }, b => { b.known.push("pl_nichts") }, b => { b.known = "alle" }, b => { b.yield = 5 }, b => { b.yield.mats = { gold: 3 } }, b => { delete b.yield.uses }, b => { delete b.yield }]) broken(lab, basis.checkBase, change)
    for (const change of [g => { g.money = -1 }, g => { g.money = 1.5 }, g => { g.money = null }, g => { g.mats.gold = 1 }, g => { g.mats.stahl = -3 }, g => { delete g.ammo }, g => { g.uses = [] }, g => { g.uses.binde = "4" }]) broken(whole.goods, werk.checkGoods, change)
    for (const change of [t => { t.niemand = t.oda }, t => { t.oda = null }, t => { t.oda.money = -5 }, t => { delete t.oda.sum }, t => { t.oda.stock.push({ use: "nichts", n: 1 }) }, t => { t.oda.stock.push({ mat: "stahl", n: 0 }) }, t => { t.oda.stock.push(null) }, t => { t.oda.stock.push({}) }, t => { t.oda.stock.push({ plan: "pl_nichts" }) }, t => { t.oda.stock = {} }, t => { t.oda.back.push({ mat: "stahl", n: 2 }) }, t => { t.oda.back = Array(9).fill({ mat: "stahl", n: 2, price: 3 }) }, t => { t.oda.made = [3] }, t => { t.moos.stock.find(one => one.bundle).ranks = [] }, t => { t.moos.stock.find(one => one.bundle).item.base = "nichts" }]) broken(s.trade, handel.checkTrade, change)
    for (const check of [basis.checkBase, werk.checkGoods, handel.checkTrade]) for (const value of [null, undefined, 5, "x", [], true]) assert.ok(check(value))
    // Arbitrary damage: never a throw, and whatever passes carries all views
    const junk = [null, undefined, -1, 0.5, "x", [], {}, true, 1e12, NaN]
    let passed = 0
    for (let i = 0; i < 2500; i++) {
        const d = { rng: i * 101 }, state = thaw(Object.assign({}, s, { base: i % 2 ? lab : s.base })), part = ["base", "goods", "trade"][i % 3]
        let at = state[part], keys = Object.keys(at)
        for (let depth = kern.whole(d, 0, 4); depth > 0; depth--) { const key = kern.pick(d, keys); if (!at[key] || typeof at[key] !== "object" || !Object.keys(at[key]).length) break; at = at[key]; keys = Object.keys(at) }
        at[kern.pick(d, keys)] = kern.pick(d, junk)
        const check = { base: basis.checkBase, goods: werk.checkGoods, trade: handel.checkTrade }[part], reason = check(state[part])
        assert.equal(typeof reason, "string")
        if (reason) continue
        passed++
        const back = thaw(state)
        if (i % 9 === 0) { basis.baseView(back); for (const id of TRADER_IDS) handel.traderView(back, id) }
    }
    assert.ok(passed > 50 && passed < 2000, String(passed))
})

// ---- Interplay with the expedition

const tourThere = existsSync(new URL("tour.mjs", R)) && existsSync(new URL("spiel.mjs", R))
test("Expedition: Heimkehr löst den Tagesabschluss aus, Etappen und Tag stimmen", { skip: tourThere ? false : "tour.mjs gibt es noch nicht" }, async () => {
    const spiel = await import(new URL("spiel.mjs", R))
    let s = spiel.newGame({ name: "Test", origin: "kurier" }, 77)
    s = Object.assign({}, s, { base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { wasser: 2, handel: 2, forschung: 1 }), research: { done: [], active: { id: "l_naht", left: 1 } } }) })
    assert.equal(spiel.check(s), "")
    const begun = spiel.apply(s, { type: "tour.start", region: "rosthain", stage: 1 })
    assert.ok(begun.ok, begun.error)
    const home = state => { for (const type of ["tour.umkehren", "tour.heim"]) { const r = spiel.apply(state, { type }); if (r.ok) { state = r.state; if (!state.trip) return state } } return state }
    // Turn back immediately: no day for research and delivery
    const short = home(begun.state)
    assert.equal(short.trip, null)
    assert.ok(short.base.yield && short.base.yield.short && short.base.research.active.left === 1)
    // After enough stages: delivery, research finished
    const far = home(Object.assign({}, begun.state, { trip: Object.assign({}, begun.state.trip, { steps: 6 }) }))
    assert.equal(far.trip, null)
    assert.ok(far.base.yield && !far.base.yield.short && far.base.yield.money > 0, "Lieferung fehlt")
    assert.deepEqual(far.base.research.done, ["l_naht"])
    assert.equal(far.day, s.day + 1)
})
