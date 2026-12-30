// Trade and economy: traders, prices, cash, buyback and the proof that there is no money machine.
//
// Proof idea: Φ = tokens + sellMax × (value of all things at full durability) + buyback rights. No holdings can ever be turned into more than Φ,
// because no sale brings more than sellMax of the value. If every action lowers Φ or leaves it unchanged, no sequence of actions creates money.
// This is checked individually for all recipes, rarities and traders with exaggerated bonuses, and also with long random chains through the real actions.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const R = new URL("../../modules/ch.paperhub.oedland/rules/", import.meta.url)
const [kern, held, geg, werk, handel, dbasis, dwaffen, dausr, dmod, dplan, dforsch, dhaendler, bal, grund, auftrag, dbesond] = await Promise.all(
    ["kern", "held", "gegenstand", "handwerk", "handel", "data/basis", "data/waffen", "data/ausruestung", "data/module", "data/plaene", "data/forschung", "data/haendler", "balance/basis", "balance/grund", "balance/auftrag", "data/besonderes"].map(name => import(new URL(name + ".mjs", R))))
const { TRADE, TRADER_RATE, CUSTOM } = bal, S = TRADE.sellMax, TRADER_IDS = dhaendler.TRADERS.map(one => one.id), EPS = 1e-6

const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const sane = value => { if (typeof value === "number") return Number.isFinite(value); return !value || typeof value !== "object" || Object.values(value).every(sane) }
function start(seed, level) {
    const s = { v: 1, seed, rng: seed, nextId: 1, day: 5, seconds: 0, difficulty: "normal", hero: null, stash: { items: [], loadouts: [null, null, null] }, goods: null, base: dbasis.newBase(), world: { regions: {}, zone: 0, flags: {} }, trade: {}, quests: { main: { chapter: 1, step: 0, progress: 0, done: false }, active: [], board: [], done: {}, rep: { gilde: 0, ziegel: 0, lampe: 0, wacht: 0 }, ending: null }, trip: null, battle: null, chronicle: [], news: {} }
    s.hero = held.newHero(s, { name: "Test", origin: "kurier" })
    s.goods = held.startGoods("kurier")
    s.hero.level = level || 1
    return s
}
// Random rich state. best: everything that improves prices and costs, up to the limit
function rich(seed, best) {
    const s = start(seed, 1), d = { rng: kern.seedFrom(seed, "reich"), nextId: 1000 }, n = (lo, hi) => kern.whole(d, lo, hi)
    s.hero.level = best ? n(30, 40) : n(1, 40)
    s.day = n(1, 200)
    s.world.zone = best ? n(0, 20) : 0
    for (const one of dbasis.ROOMS) s.base.rooms[one.id] = best ? 5 : Math.max(s.base.rooms[one.id], n(0, 5))
    for (const one of dforsch.PROJECTS) if (one.need.every(id => dbasis.isDone(s.base, id)) && (best || kern.chance(d, 60))) s.base.research.done.push(one.id)
    s.base.known = dplan.PLANS.filter(() => best || kern.chance(d, 50)).map(one => one.id)
    s.goods.money = best ? 60000 : n(0, 6000)
    for (const one of dausr.MATS) { const have = best ? 4000 : n(0, 120); if (have) s.goods.mats[one.id] = have }
    for (const one of dwaffen.AMMO) s.goods.ammo[one.id] = n(1, 200)
    for (const one of dausr.USES) s.goods.uses[one.id] = n(1, 12)
    for (const id of Object.keys(s.quests.rep)) s.quests.rep[id] = best ? 2000 : n(-400, 1700)
    for (const one of dhaendler.TRADERS) if (one.favour) { const values = one.favour.up.concat(one.favour.down, [0]); s.world.flags[one.favour.flag] = best && one.favour.up.length ? one.favour.up[0] : kern.pick(d, values) }
    if (best) { s.world.flags.stille = 1; Object.assign(s.hero.talents, { ha_feilschen: 3, ha_adressen: 2, ha_handschlag: 2, ha_theke: 2 }) }
    const lv = werk.gearLevel(s)
    for (let i = 0; i < 24; i++) { const item = geg.rollItem(d, { lv, luck: 200, maxRar: 5 }); item.id = i + 100; if (item.mods) for (const slot of Object.keys(item.mods)) if (item.mods[slot]) item.mods[slot].id = 500 + i; s.stash.items.push(item) }
    for (const base of ["o_rot", "l_kurz", "m_gross"]) for (let i = 0; i < 6; i++) s.stash.items.push(Object.assign(geg.makeMod(d, { base, q: 1 + (i > 2 ? 1 : 0) }), { id: 600 + s.stash.items.length }))
    if (best) s.hero.equip.ruck = Object.assign(geg.makeGear(d, { base: "r_kiepe", lv, rar: 4 }), { id: 900 })
    s.nextId = 2000
    return s
}
const itemWorth = item => werk.fullWorth(item) + werk.partsIn(item).reduce((n, part) => n + werk.fullWorth(part), 0) + (item.k === "w" && dwaffen.weapon(item.base).ammo ? item.rounds * werk.ammoWorth(dwaffen.weapon(item.base).ammo) : 0)
function goodsWorth(goods) {
    let n = 0
    for (const id of Object.keys(goods.mats)) n += goods.mats[id] * dausr.mat(id).value
    for (const id of Object.keys(goods.uses)) n += goods.uses[id] * werk.useWorth(id)
    for (const id of Object.keys(goods.ammo)) n += goods.ammo[id] * werk.ammoWorth(id)
    return n
}
const backWorth = one => one.item ? itemWorth(one.item) : one.n * (one.use ? werk.useWorth(one.use) : one.mat ? dausr.mat(one.mat).value : werk.ammoWorth(one.ammo))
function phi(s) {
    let n = s.goods.money + S * goodsWorth(s.goods)
    for (const item of s.stash.items) n += S * itemWorth(item)
    for (const slot of dausr.EQUIP) if (s.hero.equip[slot]) n += S * itemWorth(s.hero.equip[slot])
    for (const id of Object.keys(s.trade)) for (const one of s.trade[id].back || []) n += Math.max(0, S * backWorth(one) - one.price)
    return n
}
const TABLE = Object.assign({}, werk.ACTIONS, handel.ACTIONS)
// Executes and checks everything that must hold for every action. The input is deeply frozen, a change to it would throw.
// The repetition is expensive and therefore only runs on every fourth action
let acts = 0
function act(state, action) {
    freeze(state)
    const done = kern.perform(TABLE, state, action)
    if (acts++ % 4 === 0) assert.deepEqual(kern.perform(TABLE, state, action), done, "nicht wiederholbar")
    if (!done.ok) { assert.ok(done.error.length > 5 && !done.error.includes("undefined") && !done.error.includes("NaN"), JSON.stringify(action) + " " + done.error); return done }
    assert.ok(sane(done.state), "NaN nach " + JSON.stringify(action))
    assert.ok(done.state.goods.money >= 0 && Object.values(done.state.goods.mats).every(n => n > 0 && Number.isInteger(n)), "Vorrat unter null nach " + action.type)
    for (const one of done.items) assert.ok(one.kind && typeof one.text === "string" && one.text.length > 3 && !/undefined|NaN|null/.test(one.text), JSON.stringify(one).slice(0, 200))
    return done
}
function firstOpenDay(state, id) { for (let i = 0; i < 40; i++) { const s = Object.assign({}, state, { day: state.day + i }); if (handel.visitOf(s, id).here && handel.standingOf(s, id) > 0) return s } return null }

test("Händler: vollständige Daten, eigene Stimmen, nur bekannte Kennungen", () => {
    const flags = new Set()
    for (const file of ["ereignisse", "ereignisse-gebiete", "geschichte"]) { const t = readFileSync(new URL("data/" + file + ".mjs", R), "utf8"); for (const m of t.matchAll(/flag: (?:\{ ([^}]*) \}|\["(g_\w+)")/g)) (m[1] || m[2] + ":").split(",").forEach(part => flags.add(part.split(":")[0].trim())) }
    const regions = readFileSync(new URL("data/gebiete.mjs", R), "utf8"), seen = new Set()
    assert.equal(dhaendler.TRADERS.length, 7)
    assert.deepEqual(Object.keys(TRADER_RATE).sort(), TRADER_IDS.slice().sort())
    for (const one of dhaendler.TRADERS) {
        assert.equal(one.greet.length, auftrag.REP_RANKS.length, one.id)
        assert.ok(one.story.length >= 8 && one.sold.length >= 2 && one.bought.length >= 2 && one.poor.length && one.no.length)
        for (const each of one.story) { for (const flag of Object.keys(each.when.flag || {})) assert.ok(flags.has(flag), "Merker unbekannt: " + flag); if (each.when.boss) assert.ok(regions.includes('id: "' + each.when.boss + '"'), each.when.boss) }
        if (one.favour) assert.ok(flags.has(one.favour.flag), one.favour.flag)
        for (const text of [].concat(...one.greet, one.story.map(each => each.text), one.sold, one.bought, one.poor, one.no, one.about)) { assert.ok(!seen.has(text), "doppelt: " + text); seen.add(text); assert.ok(!/ß|[^«]!|"/.test(text), text) }
        for (const slot of one.stock.concat(one.extra, one.best)) for (const id of slot.ids || []) assert.ok({ use: dausr.use, mat: dausr.mat, ammo: dwaffen.ammoOf }[slot.k](id), id)
    }
})

test("Besuch: Oda ist immer da, andere kommen wieder, Stände besetzen sich mit der Handelsstation", () => {
    for (let seed = 1; seed <= 25; seed++) {
        const s = start(seed, 1), days = {}
        for (const id of TRADER_IDS) days[id] = 0
        for (let day = 0; day < 90; day++) {
            const now = Object.assign({}, s, { day })
            for (const id of TRADER_IDS) {
                const visit = handel.visitOf(now, id)
                if (visit.here) days[id]++
                assert.ok(visit.left >= 1 && visit.left <= TRADER_RATE[id].every)
                if (!visit.here && visit.known) { assert.ok(visit.next >= 1); assert.ok(handel.visitOf(Object.assign({}, s, { day: day + visit.next }), id).here, id); for (let i = 1; i < visit.next; i++) assert.ok(!handel.visitOf(Object.assign({}, s, { day: day + i }), id).here) }
            }
        }
        assert.equal(days.oda, 90)
        assert.equal(days.stille, 0)
        for (const id of ["jarek", "ilke", "brack", "fenna", "moos"]) assert.ok(days[id] >= 20 && days[id] < 60, id + " " + days[id])
        const full = Object.assign({}, s, { base: Object.assign({}, s.base, { rooms: Object.assign({}, s.base.rooms, { handel: 5 }) }) })
        for (const id of ["jarek", "ilke", "brack", "fenna"]) assert.ok(handel.visitOf(full, id).always)
        assert.ok(!handel.visitOf(full, "moos").always)
    }
    const s = start(3, 8)
    assert.equal(handel.traderView(s, "stille"), null)
    s.world.flags.stille = 1
    assert.ok(handel.traderView(s, "stille"))
    assert.ok(handel.isKnown(start(3, bal.STILLE_FROM), "stille"))
})

test("Angebot: vom Tag abhängig, wiederholbar, gültige Gegenstände, wächst mit Ansehen", () => {
    let changed = 0, total = 0
    for (let seed = 1; seed <= 24; seed++) for (const id of TRADER_IDS) {
        const s = firstOpenDay(rich(seed), id)
        if (!s || !handel.isKnown(s, id)) continue
        freeze(s)
        const table = handel.tableOf(s, id), ids = new Set()
        assert.deepEqual(handel.tableOf(s, id), table)
        assert.ok(table.stock.length >= 4, id + " " + table.stock.length)
        for (const offer of table.stock) {
            if (offer.item) { assert.equal(geg.checkItem(offer.item), ""); assert.ok(!ids.has(offer.item.id)); ids.add(offer.item.id); assert.ok(offer.item.k === "m" || Math.abs(offer.item.lv - werk.gearLevel(s)) <= 3) }
            else assert.ok(offer.plan || (Number.isInteger(offer.n) && offer.n > 0), JSON.stringify(offer))
        }
        const later = firstOpenDay(Object.assign({}, s, { day: s.day + TRADER_RATE[id].every }), id)
        if (later) { total++; if (JSON.stringify(handel.tableOf(later, id).stock) !== JSON.stringify(table.stock)) changed++ }
    }
    assert.ok(total > 60 && changed === total, changed + " von " + total)
    const s = start(11, 12), up = Object.assign({}, s, { quests: Object.assign({}, s.quests, { rep: { gilde: 900, ziegel: 0, lampe: 0, wacht: 0 } }) })
    const low = handel.traderView(s, "oda"), high = handel.traderView(up, "oda")
    assert.ok(high.offers.length > low.offers.length && high.offers.some(one => one.best) && !low.offers.some(one => one.best))
    assert.ok(high.offers[0].money < low.offers[0].money)
    const foe = handel.traderView(Object.assign({}, s, { quests: Object.assign({}, s.quests, { rep: { gilde: -900 } }) }), "oda")
    assert.ok(!foe.open && foe.reason && foe.offers.length === 0 && dhaendler.trader("oda").greet[0].includes(foe.greeting))
})

test("Kauf und Verkauf: Vorschau stimmt genau, Kasse begrenzt, Rückkauf stellt alles wieder her", () => {
    let bought = 0, sold = 0, capped = 0, back = 0
    for (let seed = 1; seed <= 36; seed++) for (const id of TRADER_IDS) {
        const s = firstOpenDay(rich(seed), id)
        if (!s || !handel.isKnown(s, id)) continue
        const view = handel.traderView(s, id), at = seed % view.offers.length, detail = handel.offerView(s, id, at, 2), done = act(s, detail.action)
        assert.equal(done.ok, detail.can, JSON.stringify([detail.reason, done.error]))
        if (done.ok) {
            bought++
            assert.equal(s.goods.money - done.state.goods.money, detail.money)
            assert.equal(done.state.goods.money, detail.after)
            assert.equal(done.items[0].money, detail.money)
            assert.ok(phi(done.state) <= phi(s) + EPS, "Kauf hebt Φ " + id)
            const next = handel.traderView(done.state, id)
            assert.equal(next.purse.now, view.purse.now + detail.money)
            assert.ok(next.offers.length >= view.offers.length - 1)
            if (done.items[0].item) { assert.equal(geg.checkItem(done.items[0].item), ""); assert.ok(done.items[0].item.id < 900000000 && done.items[0].item.id >= s.nextId) }
        }
        if (detail.row.n > 1 && detail.most > 0) { const most = handel.offerView(s, id, at, detail.most); assert.ok(most.can); if (detail.most < detail.max) assert.ok(!handel.offerView(s, id, at, detail.most + 1).can) }
        const list = handel.sellView(s, id), pickable = list.items.filter(one => one.can).slice(0, 1 + seed % 3)
        for (const wish of [{ ids: pickable.map(one => one.id) }, { mat: "stahl", n: s.goods.mats.stahl || 1 }, { ammo: "lang", n: 7 }, { use: "binde", n: 1 }]) {
            const quote = handel.sellQuote(s, id, wish), sale = act(s, quote.action || Object.assign({ type: "handel.verkaufen", trader: id }, wish))
            assert.equal(sale.ok, quote.can, id + JSON.stringify([wish, quote.reason, sale.error]))
            if (!sale.ok) continue
            sold++
            if (quote.short) { capped++; assert.ok(!act(s, Object.assign({}, quote.action, { accept: false })).ok) }
            assert.equal(sale.state.goods.money - s.goods.money, quote.money)
            assert.equal(sale.items[0].money, quote.money)
            assert.ok(quote.money <= view.purse.now)
            assert.ok(phi(sale.state) <= phi(s) + EPS, "Verkauf hebt Φ")
            let undone = sale.state
            const count = wish.ids ? pickable.length : 1
            for (let i = 0; i < count; i++) { const r = act(undone, { type: "handel.zurueck", trader: id, at: 0 }); assert.ok(r.ok, r.error); assert.ok(phi(r.state) <= phi(undone) + EPS); undone = r.state }
            back++
            assert.equal(undone.goods.money, s.goods.money)
            assert.ok(Math.abs(phi(undone) - phi(s)) < EPS)
            assert.equal(undone.trade[id].sum, handel.tableOf(s, id).sum)
        }
    }
    assert.ok(bought > 60 && sold > 200 && capped > 10 && back > 200, [bought, sold, capped, back].join(" "))
})

test("Ablehnungen: Lieblinge, Getragenes, Unerwünschtes, unterwegs, Unsinn", () => {
    const s = rich(5, true), id = "oda", item = s.stash.items[0]
    item.fav = true
    assert.match(act(s, { type: "handel.verkaufen", trader: id, ids: [item.id] }).error, /Liebling/)
    assert.ok(!handel.sellView(s, id).items.some(one => one.id === item.id))
    assert.match(act(s, { type: "handel.verkaufen", trader: id, ids: [900] }).error, /trägst du/)
    for (const action of [{ trader: "niemand", at: 0 }, { trader: id, at: 999 }, { trader: id, at: -1 }, { trader: id }, { trader: id, at: 0, n: 0 }, { trader: id, at: 0, n: 1.5 }, { trader: id, at: "0" }]) assert.ok(!act(s, Object.assign({ type: "handel.kaufen" }, action)).ok, JSON.stringify(action))
    for (const action of [{ ids: [] }, { ids: "alle" }, { ids: [123456] }, { mat: "gold", n: 1 }, { mat: "stahl", n: 1e9 }, { mat: "stahl", n: -4 }, {}, { ids: [s.stash.items[1].id, s.stash.items[1].id] }]) assert.ok(!act(s, Object.assign({ type: "handel.verkaufen", trader: id }, action)).ok, JSON.stringify(action))
    for (const action of [{ at: 0 }, { at: -1 }, {}]) assert.ok(!act(s, Object.assign({ type: "handel.zurueck", trader: id }, action)).ok)
    assert.match(act(Object.assign({}, s, { trip: { steps: 2 } }), { type: "handel.kaufen", trader: id, at: 0 }).error, /Basis/)
    assert.match(act(Object.assign({}, s, { battle: {} }), { type: "handel.kaufen", trader: id, at: 0 }).error, /Kampf/)
    const w = s.stash.items.find(one => one.k === "w" && !one.fav)
    assert.match(act(s, { type: "handel.verkaufen", trader: "ilke", ids: [w.id] }).error, /Waffen/)
})

test("Geschmack: jeder Händler zahlt für seine Ware mehr, Beschädigtes muss man nicht selbst reparieren", () => {
    const s = start(2, 15), terms = { total: 0, lines: [], cut: -1 }
    const samples = { oda: geg.makeGear({ rng: 1, nextId: 1 }, { base: "t_leder", lv: 10, rar: 2 }), brack: geg.makeWeapon({ rng: 1, nextId: 1 }, { base: "g_foerster", lv: 10, rar: 0 }), fenna: geg.makeMod({ rng: 1, nextId: 1 }, { base: "o_rot", q: 3 }), jarek: geg.makeGear({ rng: 1, nextId: 1 }, { base: "t_leder", lv: 10, rar: 0 }), stille: { mat: "tonkristall" }, moos: { mat: "stahl" }, ilke: { use: "tasche" } }
    for (const id of TRADER_IDS) { assert.ok(handel.isLiked(id, samples[id]), id); const value = samples[id].k ? werk.fullWorth(samples[id]) : samples[id].use ? werk.useWorth(samples[id].use) * 10 : dausr.mat(samples[id].mat).value * 10, plain = Math.floor(value * TRADER_RATE[id].sell); assert.ok(handel.sellPrice(id, terms, samples[id], 10) > plain, id) }
    for (let seed = 1; seed <= 300; seed++) {
        const d = { rng: seed, nextId: 1 }, item = geg.rollItem(d, { lv: 1 + seed % 60, kinds: ["w", "g"], maxRar: 5 })
        if (geg.durMaxOf(item)) item.dur = Math.floor(geg.durMaxOf(item) * (seed % 11) / 10)
        const cut = seed % 61, t = { total: seed % 50, lines: [], cut }
        for (const id of TRADER_IDS) { const now = handel.sellPrice(id, t, item, 1), fixed = handel.sellPrice(id, t, Object.assign({}, item, { dur: geg.durMaxOf(item) }), 1) - werk.repairCost(werk.bare(item), cut).money; assert.ok(now >= fixed, "Reparatur vor dem Verkauf lohnt: " + id); assert.ok(now <= S * werk.fullWorth(item) + EPS) }
    }
    assert.ok(s)
})

test("Gute Preise wirken bei jedem Händler, auch auf Alltägliches", () => {
    const terms = total => ({ total, lines: [], cut: -1 })
    for (const id of TRADER_IDS) for (const what of [{ use: "ration" }, { mat: "schrott" }, { ammo: "kurz" }]) assert.ok(handel.buyPrice(id, terms(25), what, 200) < handel.buyPrice(id, terms(0), what, 200) * 0.93, id + JSON.stringify(what))
})

test("Nachlass im Handwerk: nichts wird teurer, die Ersparnis kommt im Schnitt an", () => {
    const worth = cost => cost.money + Object.keys(cost.mats).reduce((n, id) => n + dausr.mat(id).value * cost.mats[id], 0), baseOf = done => ({ rooms: {}, research: { done, active: null } }), bare = baseOf([]), full = baseOf(dforsch.PROJECTS.map(one => one.id))
    const sums = { raise: [0, 0], use: [0, 0] }
    // With medicine the tokens may rise by one if the material would otherwise be worth less than the remedy. Overall it never gets more expensive
    const compare = (part, a, b, name) => { assert.ok(b.money <= a.money + (part === "use" ? 1 : 0) && worth(b) <= worth(a) && Object.keys(b.mats).every(id => b.mats[id] <= a.mats[id]), name + JSON.stringify([a, b])); sums[part][0] += worth(a); sums[part][1] += worth(b) }
    for (const [list, make] of [[dwaffen.WEAPONS, geg.makeWeapon], [dausr.GEAR, geg.makeGear]]) for (const one of list) for (let lv = one.from; lv < 40; lv += 3) for (const rar of [0, 2, 4]) { const item = make({ rng: lv, nextId: 1 }, { base: one.id, lv, rar }); compare("raise", werk.raiseCost(bare, item, 1), werk.raiseCost(full, item, 1), one.id) }
    for (const id of Object.keys(bal.MED_AT)) compare("use", werk.useCost(bare, id), werk.useCost(full, id), id)
    const saved = part => 1 - sums[part][1] / sums[part][0]
    assert.ok(saved("raise") > 0.09 && saved("raise") < 0.16, "Härteofen " + saved("raise"))
    assert.ok(saved("use") > 0.15 && saved("use") < 0.22, "Kleine Apotheke " + saved("use"))
})

test("Beweis, Preise: Einkauf von Ausrüstung nie unter 1,15, von Alltäglichem nie unter 0,88, Verkauf nie über 0,55 des Werts, bei jedem Händler, jeder Ware und masslosen Boni", () => {
    let n = 0
    for (const total of [-200, 45, 1000]) for (const id of TRADER_IDS) {
        const terms = { total, lines: [], cut: bal.CRAFT.repairMax }
        for (const lv of [1, 19, 90]) for (let rar = 0; rar <= 5; rar++) for (const [k, list, make] of [["w", dwaffen.WEAPONS, geg.makeWeapon], ["g", dausr.GEAR, geg.makeGear]]) for (const one of list) {
            const item = make({ rng: lv + rar, nextId: 1 }, { base: one.id, lv, rar: Math.min(rar, 4) })
            if (rar === 5) item.rar = 5
            const value = itemWorth(item), sold = handel.sellPrice(id, terms, item, 1), cost = handel.buyPrice(id, terms, { item }, 1)
            assert.ok(sold <= S * value + EPS && cost >= TRADE.buyMin * value - EPS && sold < cost, [id, one.id, lv, rar, sold, cost, value].join(" "))
            assert.equal(item.k, k); n++
        }
        for (const one of dmod.MODS) for (let q = 1; q <= 5; q++) { const item = geg.makeMod({ rng: 1, nextId: 1 }, { base: one.id, q }), value = werk.fullWorth(item); assert.ok(handel.sellPrice(id, terms, item, 1) <= S * value && handel.buyPrice(id, terms, { item }, 1) >= TRADE.buyMin * value - EPS); n++ }
        for (const what of dausr.MATS.map(one => ({ mat: one.id })).concat(dwaffen.AMMO.map(one => ({ ammo: one.id })), dausr.USES.map(one => ({ use: one.id })))) for (const many of [1, 2, 3, 7, 50, 999]) { const value = backWorth(Object.assign({ n: many }, what)); assert.ok(handel.sellPrice(id, terms, what, many) <= S * value + EPS && handel.buyPrice(id, terms, what, many) >= TRADE.everydayMin * value - EPS && TRADE.everydayMin > S * 1.3); n++ }
        // Bundles: even the best possible content never brings more than its price
        for (const kind of ["w", "g"]) for (const lv of [1, 12, 33, 60]) for (const ranks of [[1, 1, 1, 2], [2, 2, 2, 3]]) { const price = handel.buyPrice(id, terms, { bundle: kind, item: {}, ranks, lv }, 1), top = Math.max(...ranks); for (const one of (kind === "w" ? dwaffen.WEAPONS : dausr.GEAR).filter(each => each.from <= lv)) { const item = (kind === "w" ? geg.makeWeapon : geg.makeGear)({ rng: 3, nextId: 1 }, { base: one.id, lv, rar: top }); assert.ok(S * itemWorth(item) <= price + EPS, "Bündel " + one.id); n++ } }
    }
    assert.ok(n > 25000, String(n))
})

test("Beweis, Handwerk: Herstellen, Heben, Verbinden, Seltenheit, Zerlegen, Reparatur senken Φ für alle Stücke, Stufen und Seltenheiten", () => {
    const best = rich(1, true).base, state = { base: best, hero: { level: 40 }, world: { zone: 40 } }, all = { zerlegen: 1000, rep: 1000 }
    const matWorth = mats => Object.keys(mats).reduce((n, id) => n + mats[id] * dausr.mat(id).value, 0), paid = cost => cost.money + S * matWorth(cost.mats)
    let n = 0
    // Exaggerated: every discount at the limit, with research counted several times over
    const over = Object.assign({}, best, { research: { done: best.research.done.concat(best.research.done, best.research.done, best.research.done, best.research.done), active: null } })
    for (const base of [best, over, dbasis.newBase()]) for (const [list, make] of [[dwaffen.WEAPONS, geg.makeWeapon], [dausr.GEAR, geg.makeGear]]) for (const one of list) for (const lv of [1, 2, 6, 13, 21, 34, 55, 89]) for (let rar = 0; rar <= 4; rar++) {
        const item = Object.assign(make({ rng: lv, nextId: 1 }, { base: one.id, lv, rar }), { rounds: 0 }), value = werk.fullWorth(item)
        assert.ok(paid(werk.craftCost(base, item)) > S * value, "Herstellen " + one.id + " " + lv + " " + rar)
        for (const up of [0, 7, 60]) for (const by of [1, 5]) if (lv + by <= grund.LV_MAX) assert.ok(paid(werk.raiseCost(base, Object.assign({}, item, { up }), by)) > S * (werk.fullWorth(Object.assign({}, item, { lv: lv + by })) - value), "Heben " + one.id)
        if (rar < 4) assert.ok(paid(werk.refineCost(base, item)) > S * (werk.fullWorth(Object.assign({}, item, { rar: rar + 1 })) - value), "Seltenheit " + one.id)
        const got = werk.salvageOf(Object.assign({}, state, { base }), item, all)
        assert.ok(S * matWorth(got.mats) < S * value && matWorth(got.mats) <= Math.max(3, value * bal.SALVAGE.max / 100 + EPS), "Zerlegen " + one.id + JSON.stringify(got.mats))
        assert.ok(paid(werk.rerollCost(base, item)) > 0)
        n += 10
    }
    for (const base of [best, over, dbasis.newBase()]) {
        for (const one of dmod.MODS) for (let q = 1; q <= 5; q++) {
            const item = geg.makeMod({ rng: 1, nextId: 1 }, { base: one.id, q }), value = werk.fullWorth(item)
            assert.ok(paid(werk.craftCost(base, item)) > S * value, "Modul " + one.id)
            if (q < 5) assert.ok(paid(werk.fuseCost(base, item)) + S * bal.FUSE_N * value > S * werk.fullWorth(Object.assign({}, item, { q: q + 1 })), "Verbinden " + one.id + q)
            n += 2
        }
        for (const id of Object.keys(bal.USE_CRAFT)) { assert.ok(paid(werk.useCost(base, id)) > S * werk.useWorth(id), id); n++ }
        for (const id of Object.keys(bal.AMMO_CRAFT)) { assert.ok(paid(werk.ammoCost(base, id)) > S * werk.ammoWorth(id) * werk.ammoYield(base, id), id); n++ }
    }
    assert.ok(n > 30000, String(n))
})

// A random action. Mostly sensible, sometimes not
function anyAction(d, s) {
    const items = s.stash.items, one = items.length ? kern.pick(d, items) : { id: 1 }, id = kern.pick(d, TRADER_IDS), mats = Object.keys(s.goods.mats), bases = kern.pick(d, ["w", "g", "m"]), made = dplan.makeable(bases)
    switch (kern.whole(d, 0, 15)) {
    case 0: case 1: { const table = handel.visitOf(s, id).here ? handel.tableOf(s, id) : null, at = table ? kern.whole(d, 0, table.stock.length - 1) : 0; return { type: "handel.kaufen", trader: id, at, n: table && table.stock[at] && table.stock[at].n ? kern.whole(d, 1, table.stock[at].n) : 1 } }
    case 2: case 3: return { type: "handel.verkaufen", trader: id, ids: items.slice(0, 40).filter(() => kern.chance(d, 6)).map(each => each.id).concat([one.id]).filter((each, i, list) => list.indexOf(each) === i), accept: kern.chance(d, 50) }
    case 4: { const mat = kern.pick(d, mats); return { type: "handel.verkaufen", trader: id, mat, n: kern.whole(d, 1, Math.min(200, s.goods.mats[mat])), accept: true } }
    case 5: return kern.chance(d, 50) ? { type: "handel.verkaufen", trader: id, use: kern.pick(d, Object.keys(s.goods.uses)), n: 1, accept: true } : { type: "handel.verkaufen", trader: id, ammo: kern.pick(d, Object.keys(s.goods.ammo)), n: 10, accept: true }
    case 6: return { type: "handel.zurueck", trader: id, at: kern.whole(d, 0, 3) }
    case 7: return { type: bases === "w" ? "werk.waffe" : bases === "g" ? "werk.teil" : "werk.modul", base: kern.pick(d, made).id, rar: kern.whole(d, 0, 3), q: kern.whole(d, 1, 4) }
    case 8: { const mods = items.filter(each => each.k === "m"), first = mods.length ? kern.pick(d, mods) : one; return { type: "werk.verbinden", ids: mods.filter(each => each.base === first.base && each.q === first.q).slice(0, 3).map(each => each.id) } }
    case 9: return { type: "werk.heben", id: one.id, n: kern.whole(d, 1, 3) }
    case 10: return { type: "werk.seltenheit", id: one.id }
    case 11: return { type: "werk.zerlegen", ids: [one.id] }
    case 12: return { type: "werk.mittel", id: kern.pick(d, Object.keys(bal.USE_CRAFT).concat(Object.keys(bal.AMMO_CRAFT))), n: kern.whole(d, 1, 8) }
    case 13: return kern.chance(d, 30) ? { type: "werk.reparieren", alles: "lager" } : { type: "werk.reparieren", id: one.id }
    case 14: return { type: "werk.zusatz", id: one.id, at: 0 }
    default: return { tag: true }
    }
}
test("Beweis, Ketten: kein Schritt hebt Φ, auch nicht über viele Tage mit besten Boni", () => {
    let steps = 0, done = 0, kinds = {}, spread = 0
    for (let seed = 1; seed <= 16; seed++) {
        let s = rich(seed, seed % 3 !== 0), value = phi(s)
        const d = { rng: kern.seedFrom(seed, "kette") }, first = value
        for (let i = 0; i < 170; i++) {
            const action = anyAction(d, s)
            if (action.tag) { s = Object.assign({}, s, { day: s.day + 1 }); continue }
            const r = act(s, action)
            steps++
            if (!r.ok) continue
            const next = phi(r.state)
            assert.ok(next <= value + EPS, action.type + " hebt Φ um " + (next - value) + " " + JSON.stringify(action))
            const ids = []
            for (const item of r.state.stash.items) { assert.equal(geg.checkItem(item), "", action.type); ids.push(item.id); for (const part of werk.partsIn(item)) ids.push(part.id) }
            assert.equal(new Set(ids).size, ids.length, "doppelte Kennung nach " + action.type)
            assert.ok(r.state.stash.items.length <= Math.max(s.stash.items.length, dbasis.storeSize(s.base)))
            s = r.state; value = next; done++; kinds[action.type] = (kinds[action.type] || 0) + 1
        }
        spread += value / first / 16
    }
    assert.ok(done > 950, steps + " Schritte, " + done + " gelungen")
    assert.equal(Object.keys(kinds).length, Object.keys(TABLE).length, "nicht alle Aktionen kamen vor: " + JSON.stringify(kinds))
    assert.ok(spread < 1)
})

test("Beweis, Ketten von Hand: kaufen, verbinden, heben, veredeln, zerlegen, verkaufen kostet immer", () => {
    for (let seed = 1; seed <= 25; seed++) {
        let s = rich(seed, true)
        s.stash.items = []
        const begin = s.goods.money + S * goodsWorth(s.goods)
        const step = action => { const r = act(s, action); if (r.ok) s = r.state; return r }
        const mod = kern.pick({ rng: seed }, dplan.makeable("m").filter(one => one.from <= 36)).id
        for (let i = 0; i < 9; i++) assert.ok(step({ type: "werk.modul", base: mod, q: 1 }).ok)
        for (let q = 1; q <= 2; q++) for (;;) { const three = s.stash.items.filter(one => one.k === "m" && one.q === q).slice(0, 3).map(one => one.id); if (three.length < 3) break; assert.ok(step({ type: "werk.verbinden", ids: three }).ok) }
        const base = kern.pick({ rng: seed * 7 }, dplan.makeable("w").filter(one => one.from <= 36)).id
        assert.ok(step({ type: "werk.waffe", base, rar: 3 }).ok)
        const blade = s.stash.items[s.stash.items.length - 1].id
        step({ type: "werk.heben", id: blade, n: 2 })
        assert.ok(step({ type: "werk.seltenheit", id: blade }).ok)
        assert.ok(!step({ type: "werk.seltenheit", id: blade }).ok)
        for (let guard = 0; s.stash.items.length && guard < 80; guard++) { const id = seed % 2 ? "stille" : "oda", open = firstOpenDay(s, id); s = open; if (!step({ type: "handel.verkaufen", trader: id, ids: [s.stash.items[0].id], accept: true }).ok) step({ type: "werk.zerlegen", ids: [s.stash.items[0].id] }); s = Object.assign({}, s, { day: s.day + 1 }) }
        assert.equal(s.stash.items.length, 0)
        assert.ok(s.goods.money + S * goodsWorth(s.goods) < begin, "Gewinn in Kette " + seed)
    }
})

test("Umsatz hebt das Ansehen bei Händlern ohne Fraktion, Rückkauf zählt nicht", () => {
    const s = rich(4, true)
    s.trade = {}
    let now = firstOpenDay(s, "ilke")
    assert.equal(handel.standingOf(now, "ilke"), 1)
    let moved = 0
    for (let i = 0; i < 60 && handel.standingOf(now, "ilke") < 3; i++) { const r = act(now, { type: "handel.verkaufen", trader: "ilke", mat: "chemie", n: 100, accept: true }); if (r.ok) { moved += r.items[0].money; now = r.state } now = firstOpenDay(Object.assign({}, now, { day: now.day + 1 }), "ilke") }
    assert.ok(moved >= CUSTOM[3] && handel.standingOf(now, "ilke") === 3)
    const terms = handel.priceTerms(now, "ilke"), before = handel.priceTerms(s, "ilke")
    assert.ok(terms.total > before.total && terms.lines.some(one => one.name.includes("Geachtet")))
})
