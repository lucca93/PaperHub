// WASTELAND, luggage: equipping, modules, loadouts, sets, belt, lists. Run: node --test tests/rules/oedland-inventar.test.mjs
// Core of the check: across long random action sequences, every item including installed modules exists exactly once.
import test from "node:test"
import assert from "node:assert/strict"
import * as I from "../../modules/ch.paperhub.oedland/rules/inventar.mjs"
import * as H from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { BELT_SLOTS, STASH_SLOTS } from "../../modules/ch.paperhub.oedland/rules/balance/held.mjs"
import { ORIGINS } from "../../modules/ch.paperhub.oedland/rules/data/herkunft.mjs"
import { EQUIP, USES, use } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { CLASSES, weapon } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { SLOTS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { newBase, storeSize } from "../../modules/ch.paperhub.oedland/rules/data/basis.mjs"
import { checkItem, fits, itemName, makeGear, makeMod, makeWeapon, powerOf, rollItem, weaponStats } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { chance, perform, pick, whole } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"

const HANDS = ["prim", "sek", "nah"]
const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
function clean(value, path = "") {
    if (typeof value === "number") assert.ok(Number.isFinite(value), path + " ist keine Zahl")
    else if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|null|!|ß/.test(value), path + ": " + value)
    else if (value === undefined) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) clean(value[key], path + "." + key)
}
function fresh(seed, origin = "kaserne") {
    const d = { v: 1, seed, rng: seed, nextId: 1, day: 1, seconds: 0, difficulty: "normal", base: newBase(), trip: null, battle: null, news: [] }
    d.hero = H.newHero(d, { name: "Probe", face: "h_2", origin })
    d.goods = H.startGoods(origin)
    d.stash = { items: H.startItems(d, origin), loadouts: [null, null, null] }
    return d
}
const trip = items => ({ items, goods: { money: 0, mats: {}, ammo: {}, uses: {} } })
// Full storage, sometimes plus an expedition with finds. Accessories often duplicated, modules often identical.
function stocked(seed) {
    const d = fresh(seed, ORIGINS[seed % 6].id)
    d.base.rooms.lager = whole(d, 0, 2)
    const fill = n => {
        const out = []
        for (let i = 0; i < n; i++) out.push(chance(d, 25) ? makeMod(d, { base: pick(d, ["o_rot", "r_gummi", "l_lang", "m_gross", "m_leicht", "s_fest", "h_stahl", "x_riemen"]), q: whole(d, 1, 5) }) : chance(d, 20) ? makeGear(d, { base: pick(d, ["z_kompass", "z_kette", "z_guertel"]), lv: 5, rar: whole(d, 0, 4) }) : rollItem(d, { lv: whole(d, 1, 38), luck: 100, maxRar: 5 }))
        return out
    }
    d.stash.items = d.stash.items.concat(fill(whole(d, 5, storeSize(d.base) + 4)))
    for (const one of USES) if (chance(d, 60)) d.goods.uses[one.id] = whole(d, 1, 12)
    if (chance(d, 45)) { d.trip = trip(fill(whole(d, 3, 25))); for (const one of USES) if (chance(d, 40)) d.trip.goods.uses[one.id] = whole(d, 1, 6) }
    d.hero.hp = whole(d, 1, H.hpMaxOf(d))
    return d
}
// Everything that exists: ID → base form, each exactly once
function census(state) {
    const all = {}, add = (item, where) => { assert.ok(!all[item.id], "Doppelt: " + item.base + " " + where); assert.equal(checkItem(item), "", item.base); all[item.id] = item.k + item.base + (item.q || item.lv); if (item.k === "w") for (const slot of Object.keys(item.mods)) if (item.mods[slot]) add(item.mods[slot], "in Waffe") }
    for (const one of state.stash.items) add(one, "Lager")
    if (state.trip) for (const one of state.trip.items) add(one, "Rucksack")
    for (const slot of EQUIP) if (state.hero.equip[slot]) add(state.hero.equip[slot], slot)
    return all
}
// Ammunition in stock and in all magazines, remedies in stock and on the belt
function stores(state) {
    const ammo = Object.assign({}, state.goods.ammo), uses = {}, load = item => { if (item && item.k === "w" && weapon(item.base).ammo) ammo[weapon(item.base).ammo] = (ammo[weapon(item.base).ammo] || 0) + item.rounds }
    state.stash.items.forEach(load); if (state.trip) state.trip.items.forEach(load)
    for (const slot of HANDS) load(state.hero.equip[slot])
    for (const part of [state.goods.uses, state.trip ? state.trip.goods.uses : {}]) for (const id of Object.keys(part)) uses[id] = (uses[id] || 0) + part[id]
    for (const one of state.hero.belt) if (one && one.n) uses[one.id] = (uses[one.id] || 0) + one.n
    const sorted = map => Object.keys(map).filter(id => map[id]).sort().map(id => id + map[id]).join()
    return sorted(ammo) + "|" + sorted(uses)
}
function sound(state) {
    const hero = state.hero
    assert.equal(H.checkHero(hero), "")
    assert.equal(I.checkLoadouts(state.stash.loadouts), "")
    assert.ok(hero.equip[hero.active] && HANDS.includes(hero.active), "Immer eine Waffe in der Hand")
    assert.ok(!(hero.equip.zub1 && hero.equip.zub2 && hero.equip.zub1.base === hero.equip.zub2.base), "Zubehör doppelt")
    for (const slot of HANDS) if (hero.equip[slot]) assert.ok(hero.equip[slot].rounds <= weaponStats(hero.equip[slot]).mag)
    const belts = hero.belt.filter(one => one).map(one => one.id)
    assert.equal(new Set(belts).size, belts.length)
}
const bag = state => state.trip ? state.trip.items : state.stash.items
function anyAction(d, state) {
    const all = bag(state).concat(EQUIP.map(slot => state.hero.equip[slot]).filter(Boolean)), guns = all.filter(one => one.k === "w"), any = pick(d, all).id, gun = pick(d, chance(d, 75) ? guns.slice(-3) : guns), taught = guns.filter(one => one.presets.some(each => each)), mods = bag(state).filter(one => one.k === "m"), at = whole(d, 0, 2)
    const fitting = mods.filter(one => Object.keys(gun.mods).some(slot => !fits(gun, slot, one)))
    const roll = whole(d, 0, 99)
    if (roll < 20) return { type: "inv.anlegen", id: any }
    if (roll < 30) return { type: "inv.anlegen", id: any, slot: pick(d, EQUIP) }
    if (roll < 38) return { type: "inv.ablegen", slot: pick(d, EQUIP) }
    if (roll < 54 && fitting.length) { const part = pick(d, fitting), slot = Object.keys(gun.mods).find(one => !fits(gun, one, part)); return { type: "inv.modul", weapon: gun.id, slot, mod: part.id } }
    if (roll < 60) return { type: "inv.modul", weapon: gun.id, slot: pick(d, Object.keys(gun.mods)), mod: chance(d, 50) ? null : any }
    if (roll < 67) return { type: "inv.vorlage.sichern", weapon: gun.id, at, name: "Vorlage" }
    if (roll < 76) { const one = taught.length ? pick(d, taught) : gun, known = one.presets.findIndex(each => each); return { type: "inv.vorlage.laden", weapon: one.id, at: known >= 0 && chance(d, 80) ? known : at } }
    if (roll < 81) return { type: "inv.set.sichern", at, name: chance(d, 50) ? "Für den Pass" : null }
    if (roll < 88) return { type: "inv.set.laden", at }
    if (roll < 93) return { type: "inv.guertel", at: whole(d, 0, BELT_SLOTS - 1), id: chance(d, 20) ? null : pick(d, USES).id }
    if (roll < 95) return { type: "inv.liebling", id: any }
    if (roll < 98) return { type: "inv.waffe", active: pick(d, HANDS) }
    return pick(d, [{ type: "inv.liebling", id: any }, { type: "inv.anlegen", id: 999999 }, { type: "inv.modul", weapon: any, slot: "lauf", mod: 999999 }, { type: "inv.guertel", at: 9, id: "binde" }, { type: "inv.set.laden", at: 5 }, { type: "inv.vorlage.laden", weapon: 999999, at: 0 }, { type: "inv.waffe", active: "helm" }])
}
function journey(from, to, steps) {
    const seen = {}
    let refused = 0
    for (let seed = from; seed <= to; seed++) {
        const d = { rng: seed * 991 }
        let state = freeze(stocked(seed)), all = JSON.stringify(census(state)), kept = stores(state)
        const key = text => JSON.stringify(Object.entries(JSON.parse(text)).sort())
        all = key(all)
        for (let i = 0; i < steps; i++) {
            const action = anyAction(d, state), r = perform(I.ACTIONS, state, action)
            if (!r.ok) { refused++; clean(r.error); assert.ok(/\.$/.test(r.error) && r.error.length > 12, r.error); continue }
            seen[action.type] = (seen[action.type] || 0) + 1
            clean(r.items)
            assert.ok(r.items.length && r.items.every(one => one.text))
            assert.equal(key(JSON.stringify(census(r.state))), all, action.type)
            assert.equal(stores(r.state), kept, action.type)
            sound(r.state)
            const room = storeSize(state.base)
            if (!state.trip) assert.ok(r.state.stash.items.length <= Math.max(room, state.stash.items.length), "Lager übervoll")
            else assert.equal(JSON.stringify(r.state.stash.items), JSON.stringify(state.stash.items), "Unterwegs bleibt das Lager unberührt")
            // With the remembered fraction the ratio stays exact, upwards as well as downwards
            const was = H.hpMaxOf(state), now = H.hpMaxOf(r.state), exact = one => one.hero.hp + (one.hero.part || 0)
            assert.ok(r.state.hero.hp <= now && (Math.abs(exact(r.state) / now - exact(state) / was) < 1e-5 || r.state.hero.hp === 1), "Umziehen heilt nicht und kostet nichts")
            if (state.hero.hp === was) assert.equal(r.state.hero.hp, now)
            if (i % 9 === 0) assert.deepEqual(perform(I.ACTIONS, state, action), r)
            state = freeze(r.state)
        }
    }
    return { seen, refused }
}

test("Hin und her umziehen: nach fünfzig Runden so viele Lebenspunkte wie vorher", () => {
    const d = JSON.parse(JSON.stringify(stocked(4))), gear = {}
    d.nextId = 900000
    d.trip = null
    for (const [slot, base] of [["hose", "b_keiler"], ["helm", "k_stahl"]]) { gear[slot] = makeGear(d, { base, lv: d.hero.level, rar: 1 }); d.stash.items.push(gear[slot]) }
    d.base.rooms.lager = 5
    const go = (one, action) => { const r = perform(I.ACTIONS, one, action); assert.ok(r.ok, r.error); return r.state }
    let state = go(go(freeze(d), { type: "inv.anlegen", id: gear.hose.id }), { type: "inv.anlegen", id: gear.helm.id })
    const low = JSON.parse(JSON.stringify(state)), max = H.hpMaxOf(state)
    low.hero.hp = Math.floor(max * 0.6)
    state = freeze(low)
    for (let i = 0; i < 50; i++) {
        for (const slot of ["helm", "hose"]) state = go(state, { type: "inv.ablegen", slot })
        for (const slot of ["hose", "helm"]) state = go(state, { type: "inv.anlegen", id: gear[slot].id })
    }
    assert.equal(H.hpMaxOf(state), max)
    assert.equal(state.hero.hp, low.hero.hp)
})

test("Zufällige Folgen A: nichts entsteht, nichts verschwindet", () => {
    const { seen, refused } = journey(1, 40, 36)
    for (const type of Object.keys(I.ACTIONS)) assert.ok(seen[type] > 3, type + " kam nur " + seen[type] + " Mal vor")
    assert.ok(refused > 100)
})
test("Zufällige Folgen B: andere Startwerte, längere Folgen", () => { journey(1000, 1011, 100) })
test("Anlegen tauscht am selben Listenplatz und findet den Platz selbst", () => {
    const d = fresh(3), better = makeWeapon(d, { base: "g_wacht", lv: 9, rar: 2 }), hat = makeGear(d, { base: "k_stahl", lv: 9, rar: 0 }), bag0 = makeGear(d, { base: "r_kurier", lv: 1, rar: 0 })
    d.stash.items = [hat, better, bag0]
    let r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: better.id })
    assert.equal(r.state.hero.equip.sek.id, better.id, "Der freie Platz zuerst")
    r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: better.id, slot: "prim" })
    assert.equal(r.state.stash.items[1].id, d.hero.equip.prim.id)
    assert.match(r.items[r.items.length - 1].text, /«Wachtmeister .*» angelegt, «Förster» liegt im Lager/)
    r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: hat.id })
    assert.equal(r.state.stash.items[0].id, d.hero.equip.helm.id)
    assert.match(perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: hat.id, slot: "hose" }).error, /anderen Platz: Helm/)
    assert.match(perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: d.hero.equip.prim.id }).error, /trägst du schon/)
    // Primary and secondary can be swapped
    r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: d.hero.equip.prim.id, slot: "sek" })
    assert.equal(r.state.hero.equip.sek.id, d.hero.equip.prim.id)
    assert.equal(r.state.hero.equip.prim, null)
    assert.equal(r.state.hero.active, "sek")
})
test("Zubehör: dasselbe zweimal geht nicht, ein besseres Exemplar ersetzt das alte", () => {
    const d = fresh(4), one = makeGear(d, { base: "z_kompass", lv: 3, rar: 0 }), two = makeGear(d, { base: "z_kompass", lv: 9, rar: 3 }), chain = makeGear(d, { base: "z_kette", lv: 3, rar: 0 })
    d.hero.equip.zub1 = one; d.stash.items = [two, chain]
    assert.match(perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: two.id, slot: "zub2" }).error, /Zweimal wirkt sie nicht/)
    let r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: two.id })
    assert.equal(r.state.hero.equip.zub1.id, two.id)
    assert.equal(r.state.hero.equip.zub2, null)
    r = perform(I.ACTIONS, freeze(d), { type: "inv.anlegen", id: chain.id })
    assert.equal(r.state.hero.equip.zub2.id, chain.id)
    r = perform(I.ACTIONS, freeze(r.state), { type: "inv.anlegen", id: chain.id, slot: "zub1" })
    assert.ok(r.ok && r.state.hero.equip.zub1.id === chain.id && r.state.hero.equip.zub2.id === one.id)
})
test("Letzte Waffe, volles Lager, Unterwegs, Kampf: verständliche Ablehnungen", () => {
    const d = fresh(5)
    assert.ok(perform(I.ACTIONS, freeze(d), { type: "inv.ablegen", slot: "nah" }).ok)
    const single = JSON.parse(JSON.stringify(d)); single.hero.equip.nah = null
    assert.match(perform(I.ACTIONS, freeze(single), { type: "inv.ablegen", slot: "prim" }).error, /Eine Waffe behältst du/)
    const full = JSON.parse(JSON.stringify(d)), o = { rng: 1, nextId: 500 }
    while (full.stash.items.length < STASH_SLOTS[1]) full.stash.items.push(makeMod(o, { base: "o_kimme", q: 1 }))
    freeze(full)
    assert.ok(I.capacity(full).full && I.capacity(full).free === 0)
    assert.match(perform(I.ACTIONS, full, { type: "inv.ablegen", slot: "helm" }).error, /Lager ist voll/)
    const swap = perform(I.ACTIONS, full, { type: "inv.modul", weapon: full.hero.equip.prim.id, slot: "optik", mod: full.stash.items[1].id })
    assert.ok(swap.ok, "Anbauen geht auch bei vollem Lager")
    const again = JSON.parse(JSON.stringify(swap.state)); again.stash.items.push(makeMod(o, { base: "o_kimme", q: 1 })); freeze(again)
    assert.match(perform(I.ACTIONS, again, { type: "inv.modul", weapon: again.hero.equip.prim.id, slot: "optik", mod: null }).error, /Lager ist voll/)
    assert.ok(perform(I.ACTIONS, again, { type: "inv.modul", weapon: again.hero.equip.prim.id, slot: "optik", mod: again.stash.items[3].id }).ok, "Tauschen geht")
    const away = JSON.parse(JSON.stringify(full)); away.trip = trip([]); freeze(away)
    assert.match(perform(I.ACTIONS, away, { type: "inv.anlegen", id: away.stash.items[0].id }).error, /liegt in der Basis/)
    assert.ok(perform(I.ACTIONS, away, { type: "inv.ablegen", slot: "helm" }).ok, "Unterwegs zählt nur das Gewicht")
    assert.match(perform(I.ACTIONS, away, { type: "inv.anlegen", id: 123456 }).error, /nicht bei dir/)
    const war = JSON.parse(JSON.stringify(d)); war.battle = {}; freeze(war)
    for (const type of Object.keys(I.ACTIONS)) if (type !== "x") assert.match(perform(I.ACTIONS, war, { type, id: 1, at: 0 }).error, /Mitten im Kampf/)
})
test("Module: passend, belegt, in anderer Waffe, Munition kehrt zurück", () => {
    const d = fresh(6), gun = d.hero.equip.prim, drum = makeMod(d, { base: "m_gross", q: 5 }), small = makeMod(d, { base: "m_leicht", q: 1 }), barrel = makeMod(d, { base: "l_linse", q: 1 }), second = makeWeapon(d, { base: "g_steppe", lv: 1, rar: 0 })
    d.stash.items = [drum, small, barrel, second]
    let r = perform(I.ACTIONS, freeze(d), { type: "inv.modul", weapon: gun.id, slot: "magazin", mod: drum.id })
    assert.ok(r.ok && r.state.stash.items.length === 3)
    assert.match(perform(I.ACTIONS, r.state, { type: "inv.modul", weapon: second.id, slot: "magazin", mod: drum.id }).error, /steckt in «Förster»/)
    assert.match(perform(I.ACTIONS, r.state, { type: "inv.modul", weapon: gun.id, slot: "magazin", mod: drum.id }).error, /schon angebaut/)
    assert.match(perform(I.ACTIONS, r.state, { type: "inv.modul", weapon: gun.id, slot: "lauf", mod: barrel.id }).error, /passt nur auf/)
    assert.match(perform(I.ACTIONS, r.state, { type: "inv.modul", weapon: gun.id, slot: "lauf", mod: null }).error, /kein Modul/)
    const loaded = JSON.parse(JSON.stringify(r.state)), max = weaponStats(loaded.hero.equip.prim).mag
    loaded.hero.equip.prim.rounds = max
    const lang = loaded.goods.ammo.lang
    r = perform(I.ACTIONS, freeze(loaded), { type: "inv.modul", weapon: gun.id, slot: "magazin", mod: small.id })
    const left = weaponStats(r.state.hero.equip.prim).mag
    assert.ok(left < max)
    assert.equal(r.state.hero.equip.prim.rounds, left)
    assert.equal(r.state.goods.ammo.lang, lang + max - left)
    assert.match(I.moduleChange(loaded, { weapon: gun.id, slot: "magazin", mod: small.id }).spare, /Langpatronen zurück/)
})
test("Vorlagen: sagen, was fehlt, nehmen Baugleiches und bauen den Rest an", () => {
    const d = fresh(7), gun = d.hero.equip.prim, sight = makeMod(d, { base: "o_rot", q: 2 }), barrel = makeMod(d, { base: "l_lang", q: 2 }), grip = makeMod(d, { base: "r_form", q: 1 }), other = makeMod(d, { base: "o_rot", q: 4 }), second = makeWeapon(d, { base: "g_steppe", lv: 1, rar: 0 })
    d.stash.items = [sight, barrel, grip, other, second]
    let state = freeze(d)
    const run = action => { const r = perform(I.ACTIONS, state, action); if (r.ok) state = freeze(r.state); return r }
    for (const [slot, part] of [["optik", sight], ["lauf", barrel], ["griff", grip]]) assert.ok(run({ type: "inv.modul", weapon: gun.id, slot, mod: part.id }).ok)
    assert.ok(run({ type: "inv.vorlage.sichern", weapon: gun.id, at: 0, name: "  Weit weg  " }).ok)
    assert.equal(state.hero.equip.prim.presets[0].name, "Weit weg")
    assert.deepEqual(state.hero.equip.prim.presets[0].mods.optik, sight.id)
    assert.match(run({ type: "inv.vorlage.laden", weapon: gun.id, at: 0 }).error, /schon angebaut/)
    assert.match(run({ type: "inv.vorlage.laden", weapon: gun.id, at: 1 }).error, /keine Vorlage/)
    for (const slot of ["optik", "lauf", "griff"]) assert.ok(run({ type: "inv.modul", weapon: gun.id, slot, mod: null }).ok)
    assert.ok(run({ type: "inv.modul", weapon: second.id, slot: "lauf", mod: barrel.id }).ok)
    // The old red dot has been sold, an identical one is still there
    const sold = JSON.parse(JSON.stringify(state)); sold.stash.items = sold.stash.items.filter(one => one.id !== sight.id); state = freeze(sold)
    const bench = I.workbenchView(state, gun.id).presets[0]
    assert.deepEqual(bench.lost, ["«Langlauf» steckt in «Steppenläufer»"])
    const r = run({ type: "inv.vorlage.laden", weapon: gun.id, at: 0 }), said = r.items[r.items.length - 1].text
    assert.ok(r.ok && /teilweise angebaut. Es fehlt: «Langlauf» steckt in «Steppenläufer»/.test(said) && /Gleiche Bauart.*«Rotpunkt»/.test(said), said)
    const mods = state.hero.equip.prim.mods
    assert.ok(mods.optik.id === other.id && mods.griff.id === grip.id && mods.lauf === null)
    // Empty slots of the loadout become empty again
    assert.ok(run({ type: "inv.vorlage.sichern", weapon: gun.id, at: 2 }).ok)
    assert.equal(state.hero.equip.prim.presets[2].name, "Vorlage 3")
    assert.ok(run({ type: "inv.modul", weapon: second.id, slot: "lauf", mod: null }).ok && run({ type: "inv.modul", weapon: gun.id, slot: "lauf", mod: barrel.id }).ok)
    assert.ok(run({ type: "inv.vorlage.laden", weapon: gun.id, at: 2 }).ok)
    assert.equal(state.hero.equip.prim.mods.lauf, null)
})
test("Ausrüstungssätze: legen an, was da ist, und melden den Rest beim Namen", () => {
    const d = fresh(8), coat = makeGear(d, { base: "t_leder", lv: 6, rar: 0 }), hat = makeGear(d, { base: "k_kapuze", lv: 4, rar: 0 })
    d.stash.items = [coat, hat]
    let state = freeze(d)
    const run = action => { const r = perform(I.ACTIONS, state, action); if (r.ok) state = freeze(r.state); return r }
    assert.ok(run({ type: "inv.set.sichern", at: 0, name: "Alltag" }).ok)
    assert.ok(run({ type: "inv.anlegen", id: coat.id }).ok && run({ type: "inv.anlegen", id: hat.id }).ok && run({ type: "inv.ablegen", slot: "nah" }).ok)
    assert.ok(run({ type: "inv.set.sichern", at: 1, name: "Leise" }).ok)
    assert.match(run({ type: "inv.set.laden", at: 1 }).error, /trägst du schon/)
    assert.ok(run({ type: "inv.set.laden", at: 0 }).ok)
    assert.equal(state.hero.equip.koerper.id, d.hero.equip.koerper.id)
    assert.equal(state.hero.equip.nah.id, d.hero.equip.nah.id)
    assert.ok(I.loadoutView(state)[0].on && !I.loadoutView(state)[1].on)
    const sold = JSON.parse(JSON.stringify(state)); sold.stash.items = sold.stash.items.filter(one => one.id !== hat.id); state = freeze(sold)
    const r = run({ type: "inv.set.laden", at: 1 })
    assert.match(r.items[r.items.length - 1].text, /teilweise angelegt. Es fehlt: «Läuferkapuze» ist nicht mehr da/)
    assert.equal(state.hero.equip.koerper.id, coat.id)
    assert.equal(state.hero.equip.helm.id, d.hero.equip.helm.id, "Für Fehlendes bleibt das Bisherige")
    assert.equal(state.hero.equip.nah, null, "Leere Plätze werden leer")
    // On the road the rest stays at the base
    const away = JSON.parse(JSON.stringify(state)); away.trip = trip([]); freeze(away)
    assert.match(perform(I.ACTIONS, away, { type: "inv.set.laden", at: 0 }).error, /lässt sich nichts anlegen: .*liegt in der Basis/)
})
test("Gürtel: Vorrat und Fächer teilen sich denselben Bestand", () => {
    const d = fresh(9)
    d.goods.uses = { binde: 9, rauch: 2, ration: 8 }; d.hero.belt = [null, null, null, null]
    let state = freeze(d)
    const run = action => { const r = perform(I.ACTIONS, state, action); if (r.ok) state = freeze(r.state); return r }
    assert.ok(run({ type: "inv.guertel", at: 0, id: "binde" }).ok)
    assert.deepEqual(state.hero.belt[0], { id: "binde", n: use("binde").stack })
    assert.equal(state.goods.uses.binde, 9 - use("binde").stack)
    assert.match(run({ type: "inv.guertel", at: 0, id: "binde" }).error, /voll/)
    assert.match(run({ type: "inv.guertel", at: 1, id: "ration" }).error, /gehört nicht an den Gürtel/)
    assert.match(run({ type: "inv.guertel", at: 1, id: "tasche" }).error, /nichts davon/)
    assert.ok(run({ type: "inv.guertel", at: 1, id: "rauch" }).ok)
    assert.ok(run({ type: "inv.guertel", at: 1, id: "binde" }).ok, "Dieselbe Sorte wandert, statt doppelt zu stecken")
    assert.deepEqual(state.hero.belt.map(one => one && one.id), ["rauch", "binde", null, null])
    assert.ok(run({ type: "inv.guertel", at: 1, id: null }).ok)
    assert.equal(state.goods.uses.binde, 9)
    clean(I.beltView(state).slots.map(one => Object.assign({}, one, { id: one.id || "" })))
    assert.ok(I.beltView(state).options.every(one => one.id !== "ration"))
    const open = JSON.parse(JSON.stringify(state)); open.hero.belt = [{ id: "binde", n: 1 }, { id: "rauch", n: 0 }, null, null]; open.goods.uses = { binde: 3 }
    I.fillBelt(open)
    assert.deepEqual(open.hero.belt, [{ id: "binde", n: 4 }, { id: "rauch", n: 0 }, null, null])
    assert.deepEqual(open.goods.uses, {})
})
test("Listen: jede Sortierung, jeder Filter, Seiten ohne Lücken, Pfeile wie die Stärke", () => {
    for (let seed = 60; seed < 70; seed++) {
        const state = freeze(stocked(seed)), all = bag(state)
        for (const sort of ["neu", "staerke", "stufe", "seltenheit", "gewicht", "wert", "quatsch"]) {
            const view = I.listView(state, { sort }), ids = view.rows.map(one => one.id)
            assert.deepEqual(ids.slice().sort((a, b) => a - b), all.map(one => one.id).sort((a, b) => a - b))
            const key = { neu: one => one.id, quatsch: one => one.id, stufe: one => one.lv, seltenheit: one => one.rarity.id, gewicht: one => one.kg, wert: one => one.value }[sort]
            if (key) for (let i = 1; i < ids.length; i++) if (sort !== "stufe" || view.rows[i].k !== "m") assert.ok(key(view.rows[i - 1]) >= key(view.rows[i]), sort)
            const paged = []
            for (let page = 0; page < I.listView(state, { sort, per: 7 }).pages; page++) for (const one of I.listView(state, { sort, per: 7, page }).rows) paged.push(one.id)
            assert.deepEqual(paged, ids)
        }
        clean(I.listView(state, { sort: "staerke" }))
    // Remembered bonuses and strengths change nothing, even when the state changes
    const memo = {}, other = stocked(4)
    for (const from of [state, other, state]) for (const sort of ["staerke", "neu"]) for (const slot of ["", "zub1", "zub2", "prim", "sek"]) for (const page of [0, 1]) {
        const wish = { sort, slot, page, per: 5 }
        assert.deepEqual(I.listView(from, wish, memo), I.listView(from, wish))
    }
    assert.deepEqual(I.equipView(state, H.heroStats(state)), I.equipView(state))
    assert.deepEqual(I.capacity(state, H.heroStats(state)), I.capacity(state))
        const count = filter => I.listView(state, { filter }).total
        assert.equal(count("waffen") + count("module") + count("kleidung") + count("zubehoer"), all.length)
        assert.equal(count("lieblinge"), 0)
        for (const cls of CLASSES) assert.ok(I.listView(state, { filter: "waffen", cls: cls.id }).rows.every(one => weapon(one.base).cls === cls.id))
        for (const slot of EQUIP) for (const one of I.listView(state, { slot }).rows) {
            const item = all.find(each => each.id === one.id), worn = state.hero.equip[slot]
            assert.ok(H.slotsFor(item).includes(slot) && one.slot === slot)
            if (worn) { const bonus = I.bonusWithout(state, slot), now = powerOf(item, bonus), old = powerOf(worn, bonus); assert.equal(one.better, now > old * 1.02 + 1e-6 ? 1 : now < old * 0.98 - 1e-6 ? -1 : 0); assert.equal(one.against, itemName(worn)) } else assert.equal(one.better, 1)
        }
        for (const slot of SLOTS) assert.ok(I.listView(state, { slot: slot.id }).rows.every(one => one.k === "m"))
    }
    assert.equal(I.listView(freeze(Object.assign(fresh(1), { trip: trip([]) })), {}).text, "Der Rucksack ist leer.")
})
test("Einzelansicht und Werkstatt sagen voraus, was die Aktion bewirkt", () => {
    let compared = 0
    for (let seed = 80; seed < 94; seed++) {
        const state = freeze(stocked(seed)), d = { rng: seed }
        clean(I.equipView(state).map(one => one.item ? Object.assign({}, one, { item: Object.assign({}, one.item, { dur: one.item.dur || 0 }) }) : 0))
        for (let i = 0; i < 6; i++) {
            const item = pick(d, bag(state)), view = I.detailView(state, { id: item.id }), r = perform(I.ACTIONS, state, { type: "inv.anlegen", id: item.id })
            clean(Object.assign({}, view, { against: view.against || 0, item: Object.assign({}, view.item, { slots: 0 }) }))
            assert.equal(!view.reason, r.ok, view.reason + " / " + r.error)
            if (!r.ok) continue
            compared++
            assert.equal(r.items.find(one => one.kind === "angelegt").slot, view.slot)
            const before = H.heroStats(state), after = H.heroStats(r.state), hp = view.hero.find(one => one.id === "hp"), kg = view.hero.find(one => one.id === "kg")
            assert.equal(!!hp, before.hpMax !== after.hpMax)
            assert.equal(!!kg, before.weight !== after.weight)
            assert.deepEqual(view.hero, I.heroChange(state, r.state))
        }
        for (const gun of I.weaponsOf(state).slice(0, 5)) {
            const bench = I.workbenchView(state, gun.id)
            assert.equal(bench.weapon.id, gun.id)
            for (const slot of bench.slots) {
                const view = I.moduleView(state, { weapon: gun.id, slot: slot.slot })
                assert.equal(view.total, slot.options)
                clean(Object.assign({}, view, { now: view.now ? Object.assign({}, view.now, { dur: 0 }) : 0, rows: view.rows.map(one => Object.assign({}, one, { dur: 0 })) }))
                if (!view.rows.length) continue
                const best = view.rows[0], change = I.moduleChange(state, { weapon: gun.id, slot: slot.slot, mod: best.id }), r = perform(I.ACTIONS, state, { type: "inv.modul", weapon: gun.id, slot: slot.slot, mod: best.id })
                assert.ok(change.ok && r.ok && change.rows.length > 0)
                clean(Object.assign({}, change, { removed: change.removed || 0, module: 0 }))
                const next = I.itemOf(r.state, gun.id)
                assert.equal(next.mods[slot.slot].id, best.id)
            }
        }
    }
    assert.ok(compared > 30, String(compared))
    assert.equal(I.detailView(freeze(fresh(1)), { id: 98765 }), null)
    assert.equal(I.moduleView(freeze(fresh(1)), { weapon: 98765, slot: "lauf" }), null)
})
test("Einbau: Die Ansicht nennt das Modul, das weicht, und die Waffe zeigt, was eingebaut ist", () => {
    const d = fresh(14), old = makeMod(d, { base: "m_leicht", q: 1 }), part = makeMod(d, { base: "m_gross", q: 3 }), gun = makeWeapon(d, { base: d.hero.equip.prim.base, lv: 1, rar: 0 })
    for (const slot of Object.keys(gun.mods)) gun.mods[slot] = null
    for (const slot of Object.keys(d.hero.equip.prim.mods)) d.hero.equip.prim.mods[slot] = null
    d.hero.equip.prim.mods.magazin = old
    d.stash.items.push(part, gun)
    freeze(d)
    const mounts = I.detailView(d, { id: part.id }).mounts, at = id => mounts.filter(one => one.id === id)[0]
    assert.equal(at(d.hero.equip.prim.id).old, itemName(old))
    assert.equal(at(gun.id).old, "")
    assert.deepEqual(I.detailView(d, { id: d.hero.equip.prim.id }).item.fitted, { magazin: "m_leicht" })
    assert.equal(I.detailView(d, { id: gun.id }).item.fitted, null)
    assert.equal(I.listView(d, { filter: "alle", sort: "staerke" }).rows.filter(one => one.id === gun.id)[0].fitted, null)
})
test("Gürtel: Steckt dasselbe Mittel in zwei Fächern, stehen beide da", () => {
    const d = fresh(15)
    d.hero.belt = [null, { id: "binde", n: 1 }, { id: "binde", n: 1 }, null]
    d.goods.uses = { binde: 2, rauch: 1 }
    const at = id => I.beltView(freeze(d)).options.filter(one => one.id === id)[0].at
    assert.deepEqual(at("binde"), [1, 2])
    assert.deepEqual(at("rauch"), [])
})
test("Lieblinge und gehaltene Waffe", () => {
    const d = fresh(12), part = makeMod(d, { base: "o_kimme", q: 1 })
    d.hero.equip.prim.mods.optik = part
    let r = perform(I.ACTIONS, freeze(d), { type: "inv.liebling", id: part.id })
    assert.ok(r.ok && r.state.hero.equip.prim.mods.optik.fav && !d.hero.equip.prim.mods.optik.fav)
    r = perform(I.ACTIONS, freeze(r.state), { type: "inv.liebling", id: part.id })
    assert.ok(!r.state.hero.equip.prim.mods.optik.fav)
    r = perform(I.ACTIONS, freeze(d), { type: "inv.waffe", active: "nah" })
    assert.equal(r.state.hero.active, "nah")
    assert.match(perform(I.ACTIONS, freeze(d), { type: "inv.waffe", active: "sek" }).error, /keine Waffe/)
    assert.match(perform(I.ACTIONS, freeze(d), { type: "inv.waffe", active: "prim" }).error, /schon in der Hand/)
})
