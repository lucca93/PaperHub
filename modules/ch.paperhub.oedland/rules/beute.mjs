// Loot: what opponents and locations yield. Rarity with bad-luck protection, focus of the area, unique items at fixed sources.
//
//   dropFor(d, { spot, enemies: [{ id, elite }], region, lv, stage, luck, min, kinds, items, money, mats, more }) → loot
//     spot: key from LOOT (kampf, elite, boss, fund, versteck, raetsel, ziel) · everything else may be missing · enemy: short form for a single opponent
//     items, money, mats, ammo, use, plan: replace the value from LOOT · more: factor on marks · min: minimum rarity of the first item
//   loot = { items: [item], money, mats: { id: n }, ammo: { id: n }, uses: { id: n }, plan: id|null, note: note|null }
//   collect(d, loot, out)   credits everything except the items. On the way into the backpack (trip.goods), otherwise into the stock. Blueprints are remembered.
//   lootItem(d, wish)       a single find with bad-luck protection: { region, lv, stage, luck, min, max, kinds, classes, slots, base: [base forms] }
//
// d needs rng, nextId and the sections hero, goods, base, world, trip.
// Memory in world.flags: pech2 to pech4 (finds since the last item of this rarity), uq_<id> (unique item already found), nz_<id> (note already found).
import { between, chance, clamp, pick, plural, thousands, weighted } from "./kern.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { ITEM_ROLL, LEGEND } from "./balance/gegenstand.mjs"
import { AMMO_FIND, LOOT, LOOT_AIM, LOOT_MORE, LOOT_RARITY, MATS_WORTH, MONEY, NOTE_FIND, STAGE_LUCK, UNIQUE_AGAIN, USE_FIND } from "./balance/tour.mjs"
import { MATS, USES, gear, mat, matWord, use } from "./data/ausruestung.mjs"
import { AMMO, ammoOf, weapon } from "./data/waffen.mjs"
import { mod } from "./data/module.mjs"
import { unique } from "./data/besonderes.mjs"
import { plan, rollPlan } from "./data/plaene.mjs"
import { foe } from "./data/gegner.mjs"
import { region } from "./data/gebiete.mjs"
import { note, notesOf } from "./data/notizen.mjs"
import { itemName, makeGear, makeMod, makeWeapon, rarityOf, rollItem } from "./gegenstand.mjs"
import { difficultyOf, heroStats } from "./held.mjs"
import { capacity, detailView, fillBelt, listView } from "./inventar.mjs"
import { learnPlan, matsText, salvageOf } from "./handwerk.mjs"

export const noLoot = () => ({ items: [], money: 0, mats: {}, ammo: {}, uses: {}, plan: null, note: null })
const add = (into, id, n) => { if (n > 0) into[id] = (into[id] || 0) + n }
export const moneyUnit = lv => MONEY.base + MONEY.perLevel * lv
export const matsUnit = lv => MATS_WORTH.base + MATS_WORTH.perLevel * lv
export const rankOfItem = item => item.k === "m" ? item.q - 1 : item.rar

// ---- Unique items. Every final boss carries one, three more lie in caches.

export const BOSS_UNIQUE = {
    b_zahn: "u_mira", b_borke: "u_heimweh", b_schaffner: "u_fahrplan", b_witwe: "u_salz", b_schmelz: "u_schmelz", b_vael: "u_kantor", b_rhun: "u_rhun", b_glas: "u_glas", b_winter: "u_winter", b_null: "u_null", b_hausm: "u_hausm", b_nadel: "u_nadel"
}
const HIDDEN_UNIQUE = { glasfelder: "u_gelb", dornwall: "u_dornwall" }
export const hasFound = (d, id) => !!d.world.flags["uq_" + id]
function makeUnique(d, id, lv) {
    const one = unique(id), wish = { uq: id, lv: clamp(Math.max(lv, one.from), 1, LV_MAX) }
    d.world.flags["uq_" + id] = 1
    return one.kind === "w" ? makeWeapon(d, wish) : makeGear(d, wish)
}

// ---- Rarity

function rollRank(d, wish, lo, hi) {
    const lv = wish.lv, flags = d.world.flags, boost = STAGE_LUCK[clamp((wish.stage || 1) - 1, 0, STAGE_LUCK.length - 1)] * difficultyOf(d).loot * (wish.boost || 1), luck = 1 + (wish.luck || 0) / 100 * LOOT_RARITY.luck
    const allowed = r => r <= hi && lv >= ITEM_ROLL.rarityFrom[r]
    let least = lo
    const ranks = []
    for (let r = lo; r <= hi; r++) {
        if (r > lo && !allowed(r)) continue
        const since = flags["pech" + r] || 0, pity = LOOT_RARITY.pity[r]
        let weight = LOOT_RARITY.weights[r] * (r >= 2 ? boost : 1) * (1 + (luck - 1) * r)
        if (pity && allowed(r)) {
            if (since >= pity[1]) least = Math.max(least, r)
            else if (since > pity[0]) weight *= 1 + LOOT_RARITY.pityRise * (since - pity[0]) / (pity[1] - pity[0])
        }
        ranks.push({ r, weight })
    }
    const found = weighted(d, ranks.filter(one => one.r >= least), one => one.weight)
    return found ? found.r : lo
}
function remember(d, rank, lv) {
    for (let r = 2; r <= 4; r++) if (lv >= ITEM_ROLL.rarityFrom[r]) d.world.flags["pech" + r] = rank >= r ? 0 : (d.world.flags["pech" + r] || 0) + 1
}

// ---- One find

const wornClasses = d => { const out = []; for (const slot of ["prim", "sek", "nah"]) { const one = d.hero.equip[slot], cls = one ? weapon(one.base).cls : null; if (cls && out.indexOf(cls) < 0) out.push(cls) } return out }
function makeBase(d, base, wish, rank) {
    if (weapon(base) && !(wish.kinds && wish.kinds.length === 1 && wish.kinds[0] === "m")) return makeWeapon(d, { base, lv: wish.lv, rar: rank })
    return gear(base) ? makeGear(d, { base, lv: wish.lv, rar: rank }) : mod(base) ? makeMod(d, { base, q: rank + 1 }) : null
}
// highest rank a find of this level may have
const rankCap = (wish, lv) => { let top = wish.max === undefined || wish.max === null ? 4 : wish.max; while (top > 0 && lv < ITEM_ROLL.rarityFrom[top]) top--; return top }
const plenty = (focus, key) => !!focus && !!focus.more && focus.more.indexOf(key) >= 0
export function lootItem(d, wish) {
    const area = region(wish.region), focus = area ? area.loot : null, luck = wish.luck === undefined ? heroStats(d, { weapons: false }).all.fund || 0 : wish.luck, lv = clamp(Math.floor(wish.lv || 1), 1, LV_MAX)
    const rank = rollRank(d, { lv, stage: wish.stage, luck, boost: wish.boost }, clamp(wish.min || 0, 0, 4), clamp(wish.max === undefined || wish.max === null ? 4 : wish.max, wish.min || 0, 4))
    let item = null
    if (wish.base) item = makeBase(d, pick(d, wish.base), { lv, kinds: wish.kinds }, rank)
    if (!item) {
        const base = { w: 1, m: 1, g: 1 }, free = !wish.classes && !wish.slots, ask = { lv, luck: 0, minRar: rank, maxRar: rank }
        const kind = weighted(d, ["w", "m", "g"], k => wish.kinds && wish.kinds.indexOf(k) < 0 ? 0 : (focus ? focus.kinds[k] : base[k]) * (wish.lean ? wish.lean[k] || 0 : 1)) || "g", aim = between(d, 0, 100)
        let classes = wish.classes || null, slots = wish.slots || null, only = null
        if (free && kind !== "g" && aim < LOOT_AIM.own) classes = wornClasses(d)
        else if (free && focus && aim < LOOT_AIM.own + LOOT_AIM.region) { if (kind === "g") { if (focus.wear && aim < LOOT_AIM.own + LOOT_AIM.region / 2) only = focus.wear; else slots = focus.slots } else if (kind === "m" && focus.mods) only = focus.mods; else classes = focus.classes }
        item = rollItem(d, Object.assign({ kinds: [kind], classes, slots, only }, ask)) || rollItem(d, Object.assign({ kinds: [kind] }, ask)) || rollItem(d, Object.assign({ kinds: ["g"] }, ask))
    }
    if (item && item.k === "m" && plenty(focus, "fine") && item.q <= rankCap(wish, lv) && chance(d, LOOT_MORE.fine)) item.q++
    if (item) remember(d, rankOfItem(item), lv)
    return item
}

// ---- Resources, ammunition, supplies

// Resources of the value worth, matching area and level. Expensive ones come rarely, but with the same total value.
export function lootMats(d, into, worth, areaId, lv, stage) {
    const area = region(areaId), own = area ? area.loot.mats : {}
    for (let i = 0; i < 2; i++) {
        const wide = (stage || 1) > 1 && chance(d, 40), one = weighted(d, MATS, each => each.from > lv + 2 ? 0 : wide ? (each.id === "echosplitter" ? 0 : 1) : own[each.id] || 0) || MATS[0]
        const exact = worth / 2 / one.value, n = Math.floor(exact) + (chance(d, exact % 1 * 100) ? 1 : 0)
        add(into, one.id, n)
    }
}
export function lootAmmo(d, into, packs) {
    const own = []
    for (const slot of ["prim", "sek", "nah"]) { const one = d.hero.equip[slot], kind = one ? weapon(one.base).ammo : null; if (kind && own.indexOf(kind) < 0) own.push(kind) }
    const kind = own.length && chance(d, AMMO_FIND.own) ? pick(d, own) : pick(d, AMMO).id
    add(into, kind, Math.max(1, Math.round(ammoOf(kind).n * packs * between(d, AMMO_FIND.lo, AMMO_FIND.hi))))
}
export function lootUse(d, into, lv) {
    const one = weighted(d, USES, each => each.from <= lv + 1 ? USE_FIND[each.id] || 0 : 0)
    if (one) add(into, one.id, one.id === "ration" && chance(d, 50) ? 2 : 1)
}

// A note of the area that is still missing, or null. It is stored in world.flags (nz_<id>) so that it only appears once.
export function lootNote(d, areaId, id) {
    const one = id && note(id) ? note(id) : notesOf(areaId).filter(each => !d.world.flags["nz_" + each.id])[0]
    if (!one || d.world.flags["nz_" + one.id]) return null
    d.world.flags["nz_" + one.id] = 1
    return one.id
}
export const noteView = id => { const one = note(id); return one ? { id: one.id, title: one.title, who: one.who, when: one.when, text: one.text } : null }

// ---- All together

export function dropFor(d, wish) {
    const spot = wish.spot || (wish.enemy ? foe(wish.enemy) && foe(wish.enemy).boss ? "boss" : "kampf" : "fund"), how = Object.assign({}, LOOT[spot]), stats = heroStats(d, { weapons: false }), rules = stats.rules, loot = noLoot()
    for (const key of ["items", "money", "mats", "ammo", "use", "plan"]) if (wish[key] !== undefined) how[key] = wish[key]
    const luck = wish.luck === undefined ? stats.all.fund || 0 : wish.luck, lv = clamp(Math.floor(wish.lv || 1), 1, LV_MAX), stage = wish.stage || 1, foes = wish.enemies || (wish.enemy ? [{ id: wish.enemy, elite: wish.elite }] : [])
    const ask = { region: wish.region, lv, stage, luck, lean: wish.lean, kinds: wish.kinds, boost: wish.boost }, area = region(wish.region), often = key => (how[key] || 0) * (plenty(area ? area.loot : null, key) ? LOOT_MORE[key] : 1)

    // items, the unique one first
    const prize = spot === "boss" ? foes.map(one => BOSS_UNIQUE[one.id]).filter(one => one)[0] : spot === "versteck" ? HIDDEN_UNIQUE[wish.region] || "u_naht" : null
    if (prize && (spot === "boss" ? !hasFound(d, prize) || chance(d, UNIQUE_AGAIN) : lv >= unique(prize).from - 2 && chance(d, hasFound(d, prize) ? LOOT.versteck.unique / 4 : LOOT.versteck.unique))) loot.items.push(makeUnique(d, prize, lv))
    const elites = spot === "kampf" ? foes.filter(one => one.elite && (one.elite === true || one.elite.length > 0)).length : 0
    const n = Math.max(0, how.items) + (chance(d, how.more + elites * LOOT.eliteMore + (how.more ? luck * LOOT.luckMore : 0)) ? 1 : 0)
    for (let i = 0; i < n; i++) {
        const item = lootItem(d, Object.assign({ min: i === 0 ? Math.max(how.min || 0, wish.min || 0) : 0 }, ask))
        if (item) loot.items.push(item)
    }

    // marks and resources
    let money = foes.length ? 0 : how.money, mats = foes.length ? 0 : how.mats
    for (const one of foes) {
        const who = foe(one.id), share = who.threat / LOOT.group, human = who.fam === "mensch"
        money += how.money * share * (LOOT.famMoney[who.fam] || 0) * (human ? 1 + ((rules.taschen ? rules.taschen.more : 0) + (stats.fx.indexOf("goldzahn") >= 0 ? LEGEND.goldzahn.money : 0)) / 100 : 1)
        mats += how.mats * share * (LOOT.famMats[who.fam] || 0)
        if (who.fam === "maschine" && rules.ausschlachten && chance(d, rules.ausschlachten.chance)) {
            const extra = weighted(d, MATS, each => each.from > lv || each.value > LOOT.spareValue ? 0 : each.id === "stahl" || each.id === "feinteile" || each.id === "elektronik" || each.id === "schrott" ? each.value : 0)
            add(loot.mats, extra.id, rules.ausschlachten.n)
        }
    }
    loot.money = Math.round(moneyUnit(lv) * money * (wish.more || 1) * between(d, 0.8, 1.2))
    if (mats > 0) lootMats(d, loot.mats, matsUnit(lv) * mats, wish.region, lv, stage)
    if (chance(d, often("ammo"))) lootAmmo(d, loot.ammo, wish.packs || 1)
    if (chance(d, often("use"))) lootUse(d, loot.uses, lv)
    if (chance(d, often("plan"))) loot.plan = rollPlan(d, { lv, known: d.base.known })
    if (NOTE_FIND[spot] && chance(d, NOTE_FIND[spot])) loot.note = lootNote(d, wish.region)
    return loot
}

// ---- Crediting

const bag = d => d.trip ? d.trip.goods : d.goods
export function collect(d, loot, out) {
    const into = bag(d), uses = Object.keys(loot.uses)
    into.money += loot.money
    for (const id of Object.keys(loot.mats)) add(into.mats, id, loot.mats[id])
    for (const id of uses) add(into.uses, id, loot.uses[id])
    // In combat, stock and backpack count together. They stay separate because a defeat only empties the backpack.
    for (const id of Object.keys(loot.ammo)) add(into.ammo, id, loot.ammo[id])
    if (uses.length) fillBelt(d)
    if (loot.plan) learnPlan(d, loot.plan, out)
    if (out && loot.note) out.push({ kind: "notiz", id: loot.note, text: "Notiz gefunden: «" + note(loot.note).title + "»." })
    const text = goodsText(loot)
    if (out && text) out.push({ kind: "gewinn", money: loot.money, mats: loot.mats, ammo: loot.ammo, uses: loot.uses, text: text + "." })
    if (out) for (const item of loot.items) out.push({ kind: "beute", id: item.id, k: item.k, base: item.base, uq: item.uq || null, rarity: rarityOf(item).id, text: itemName(item) + (item.k === "m" ? "" : ", Stufe " + item.lv) + ", " + rarityOf(item).name + "." })
}
// lines for display: [{ id, kind, n, text }]
export function goodsLines(loot) {
    const out = []
    if (loot.money) out.push({ id: "marken", kind: "money", n: loot.money, text: plural(loot.money, "Marke", "Marken") })
    for (const one of MATS) if (loot.mats[one.id]) out.push({ id: one.id, kind: "mat", n: loot.mats[one.id], text: thousands(loot.mats[one.id]) + " " + matWord(one.id, loot.mats[one.id]) })
    for (const one of AMMO) if (loot.ammo[one.id]) out.push({ id: one.id, kind: "ammo", n: loot.ammo[one.id], text: thousands(loot.ammo[one.id]) + " " + one.name })
    for (const one of USES) if (loot.uses[one.id]) out.push({ id: one.id, kind: "use", n: loot.uses[one.id], text: loot.uses[one.id] + " × " + one.name })
    return out
}
export function goodsText(loot) { return goodsLines(loot).map(one => one.text).join(", ") }

// ---- Views

// Loot of the current location, ready for display. null if there is none right now.
//   { title, text, lines: [{ id, kind, n, text }], plan: name|"", note: null|{ id, title, who, when, text }, items: rows as in listView plus { kgAfter, tooHeavy, salvage }, left, bag: { n, weight, carry, load, state, text, note }, all: load if you take everything, canGo, reason }
export function lootView(state) {
    const trip = state.trip, spot = trip ? trip.spot : null, loot = spot ? spot.loot : null
    if (!loot || trip.phase !== "beute") return null
    const now = capacity(state), rows = listView(withBag(state, loot.items), { sort: "staerke" }).rows, by = {}
    for (const item of loot.items) by[item.id] = item
    let kg = 0
    const items = rows.map(row => {
        kg += row.kg
        const part = salvageOf(state, by[row.id])
        return Object.assign({}, row, { kgAfter: now.weight + row.kg, tooHeavy: now.weight + row.kg > now.carry, salvage: matsText(part.mats) })
    })
    return {
        title: loot.title, text: loot.text, lines: goodsLines(loot), plan: loot.plan ? plan(loot.plan).name : "", note: loot.note ? noteView(loot.note) : null, items, left: items.length,
        bag: { n: trip.items.length, weight: now.weight, carry: now.carry, load: now.load, state: now.state, text: now.text, note: now.note }, all: { weight: Math.round((now.weight + kg) * 10) / 10, over: now.weight + kg > now.carry },
        canGo: !now.over, reason: now.over ? now.note : ""
    }
}
function withBag(state, items) { return Object.assign({}, state, { trip: Object.assign({}, state.trip, { items }) }) }
// Single view with comparison for an item still lying on the ground. Form as detailView in inventar.mjs, plus salvage
export function lootDetail(state, wish) {
    const loot = state.trip && state.trip.spot ? state.trip.spot.loot : null, item = loot ? loot.items.filter(one => one.id === wish.id)[0] : null
    return item ? Object.assign(detailView(withBag(state, state.trip.items.concat([item])), wish), { salvage: matsText(salvageOf(state, item).mats) }) : null
}
export const useName = id => use(id) ? use(id).name : ""
