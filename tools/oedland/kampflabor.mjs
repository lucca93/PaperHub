// Test bench for fights: an empty field with exactly the figures, obstacles and properties that a test needs. For tests/rules/oedland-kampf*.test.mjs.
//   lab(wish)              → { d, b }   d created via startBattle as in the game, b the fight with a cleared field
//     lv, weapon { base | uq, leg, mod } | false, slot, gear [{ base | uq, leg }], set, talents { kennung: rang }, belt, at { x, y }, ap
//     foes [{ id, x, y, lv, hp, elite, status }], objects [[art, x, y]], zones [[art, x, y, rounds]], goal, ambush, round, plan: false omits intentions
//   many(b, action, n)     → n executions of the same action with different randomness: { n, runs: [{ battle, items }], rate(test) }
//   turn(b)                → lets everyone else act until the player character is up again: { battle, items }
import { act, enemyStep, startBattle } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { planAll } from "../../modules/ch.paperhub.oedland/rules/gegnerzug.mjs"
import { attach, fits, makeGear, makeMod, makeWeapon, weaponStats } from "../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { newHero, heroStats, startGoods } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { GEAR, gear } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { MODS } from "../../modules/ch.paperhub.oedland/rules/data/module.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"

export const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
export const seedOf = i => (i * 2654435761 + 97) >>> 0

function armed(d, wish, lv) {
    let item = makeWeapon(d, { base: wish.base, uq: wish.uq, lv, rar: 0 })
    if (wish.leg) { item.rar = 4; item.leg = wish.leg }
    if (wish.mod) {
        const slot = Object.keys(item.mods).find(one => MODS.some(m => m.fx === wish.mod && !fits(item, one, { k: "m", base: m.id }))), base = MODS.find(m => m.fx === wish.mod && slot && !fits(item, slot, { k: "m", base: m.id }))
        if (!base) throw new Error("No module with " + wish.mod + " fits " + item.base)
        item = attach(item, slot, makeMod(d, { base: base.id, q: 5 })).weapon
    }
    item.rounds = weaponStats(item).mag
    return item
}
export function lab(ask) {
    const wish = ask || {}, lv = wish.lv || 10, d = { rng: wish.seed || 12345, nextId: 1, difficulty: wish.difficulty || "normal", base: null, trip: null, battle: null }, hero = newHero(d, { name: "Probe", origin: wish.origin || "kaserne" })
    Object.assign(d, { hero, goods: startGoods(wish.origin || "kaserne") })
    hero.level = lv
    hero.equip = { prim: null, sek: null, nah: null, helm: null, koerper: null, hose: null, hand: null, schuh: null, ruck: null, zub1: null, zub2: null }
    hero.talents = Object.assign({}, wish.talents || null)
    hero.belt = [0, 1, 2, 3].map(i => wish.belt && wish.belt[i] ? { id: wish.belt[i], n: 5 } : null)
    const slot = wish.slot || "prim"
    if (wish.weapon !== false) hero.equip[slot] = armed(d, wish.weapon || { base: "g_steppe" }, lv)
    if (wish.blade) hero.equip.nah = armed(d, { base: wish.blade }, lv)
    if (wish.set) for (const one of GEAR.filter(g => g.set === wish.set)) hero.equip[one.slot] = makeGear(d, { base: one.id, lv, rar: 0 })
    for (const one of wish.gear || []) { const item = makeGear(d, { base: one.base, uq: one.uq, lv, rar: 0 }); if (one.leg) { item.rar = 4; item.leg = one.leg } const place = gear(item.base).slot; hero.equip[place === "zub" ? "zub1" : place] = item }
    hero.active = wish.hand || slot
    hero.hp = heroStats(d).hpMax
    d.goods.money = wish.money === undefined ? 100000 : wish.money
    d.goods.ammo = { kurz: 900, lang: 900, schrot: 900, zelle: 900, bolzen: 900 }
    d.trip = { items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} }, steps: wish.way || 0, saved: {} }
    const foes = wish.foes || [{ id: "pluenderer", x: 4, y: 4 }], refused = startBattle(d, { enemies: foes.map(f => ({ id: f.id, lv: f.lv || lv, elite: f.elite || null })), region: "rosthain", ground: "strasse", goal: wish.goal || null, ambush: wish.ambush || null, rules: wish.rules || null }, wish.out || [])
    if (refused) throw new Error(refused)
    const b = d.battle, h = b.units[0]
    if (wish.raw) return { d, b }
    b.objects = (wish.objects || []).map((o, i) => ({ id: i + 1, kind: o[0], x: o[1], y: o[2], hp: 100 }))
    b.zones = (wish.zones || []).map(z => ({ kind: z[0], x: z[1], y: z[2], left: z[3] === undefined ? -1 : z[3] }))
    Object.assign(h, wish.at || { x: 4, y: 7 })
    h.hidden = !!wish.hidden
    if (h.hidden) h.status.verborgen = 3; else delete h.status.verborgen
    b.trail = [{ x: h.x, y: h.y }]
    if (wish.ap) h.ap = wish.ap
    if (wish.hp) h.hp = Math.max(1, Math.round(h.hpMax * wish.hp))
    if (wish.round) b.round = wish.round
    Object.assign(h.status, wish.status || null)
    foes.forEach((f, i) => { const u = b.units[i + 1]; u.x = f.x; u.y = f.y; if (f.hp) { u.hp = f.hp; u.hpMax = f.hpMax || f.hp } Object.assign(u.status, f.status || null); if (f.ausw !== undefined) u.ausw = f.ausw })
    if (wish.plan === false) for (const u of b.units) u.intent = u.uid === 1 ? null : { kind: "naehern", text: "Prüfung." }
    else planAll(b)
    return { d, b: freeze(b) }
}
export function many(b, action, n) {
    const runs = []
    for (let i = 0; i < n; i++) {
        const r = act(Object.assign({}, b, { rng: seedOf(i) }), action)
        if (!r.ok) throw new Error("Rejected: " + r.error)
        runs.push(r)
    }
    return { n, runs, rate: test => runs.filter(test).length / n }
}
export function turn(b, seed) {
    let now = seed === undefined ? b : Object.assign({}, b, { rng: seedOf(seed) }), items = [], steps = 0
    if (now.turn === "held") { const r = act(now, { type: "ende" }); if (!r.ok) throw new Error(r.error); now = r.battle; items = r.items.slice() }
    while (now.turn === "gegner" && steps++ < 60) { const r = enemyStep(now); now = r.battle; items = items.concat(r.items) }
    return { battle: now, items }
}
// A fight state with one change, without touching the old one
export const but = (b, change) => { const c = copy(b); change(c, c.units[0], c.units[1]); return freeze(c) }
