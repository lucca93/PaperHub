// Crafting: craft, repair, raise, combine, reroll affixes, raise rarity, dismantle.
//
// Costs are always { money, mats: { id: n } } and are shown before paying. Randomness only decides affixes and quirks,
// never whether something succeeds. Everything else is fixed in advance, and what the views show is exactly what happens afterwards.
//
// No money machine: every expense is computed from the trade value of the gain and secured downwards by settle().
// So with every step, the sum of tokens and the best possible sale proceeds of all things goes down. The proof is in tests/rules/oedland-handel.test.mjs.
//
// For other domains:
//   salvageOf(state, item) → { mats, mods, rounds, ammo }   materials, free modules and rounds from dismantling, also on the road
//   gearLevel(state)                                        level that goods, forge and rewards are based on
//   learnPlan(d, id, out)                                   records a blueprint (section base), returns true if it is new
import { clamp, comma, copy, isWhole, plural, quoted as named, round1, thousands } from "./kern.mjs"
import { isGood, stat, statText } from "./werte.mjs"
import { LEVEL_CAP, LV_MAX, RARITY } from "./balance/grund.mjs"
import {
    AMMO_CRAFT, AMMO_WORTH, CRAFT, CRAFT_BATCH, FUSE_N, MED_AT, MIX, MIX_FROM, MOD_CRAFT_Q, MOD_FUSE_Q, MOD_TIER, RAISE_LOOK, REFINE_AT, REFINE_MAX, REROLL_AT, SALVAGE,
    SHOP_SALVAGE, SMITH_LEVEL, SMITH_RARITY, SMITH_REPAIR, TOOL_AT, TRADE, USE_CRAFT, ZONE_GEAR
} from "./balance/basis.mjs"
import { EQUIP, GEAR_SLOTS, MATS, USES, gear, mat, matWord, use } from "./data/ausruestung.mjs"
import { AMMO, CLASSES, ammoOf, weapon, weaponClass } from "./data/waffen.mjs"
import { QUALITIES, SLOTS, mod } from "./data/module.mjs"
import { AFFIXES, LEGENDS, RARITIES } from "./data/besonderes.mjs"
import { perk, room, stageOf, storeSize } from "./data/basis.mjs"
import { makeable, opensNames, plan, planOf, planReason } from "./data/plaene.mjs"
import { compareItems, durMaxOf, itemName, itemView, makeGear, makeMod, makeWeapon, modText, powerOf, raiseLevel, raiseRarity, rarityOf, rerollAffix, valueOf } from "./gegenstand.mjs"
import { heroStats, slotName, slotsFor } from "./held.mjs"

const quoted = item => named(itemName(item))
const HOME_ONLY = "Das geht nur in der Basis."
const busy = d => d.battle ? "Mitten im Kampf ist dafür keine Zeit." : d.trip ? HOME_ONLY : ""

// ---- Value

const matWorth = mats => { let total = 0; for (const id of Object.keys(mats)) total += mat(id).value * mats[id]; return total }
export const ammoWorth = id => ammoOf(id).value * AMMO_WORTH                 // Trade value of one round
export const useWorth = id => use(id).value
export const partsIn = item => item.k === "w" ? Object.keys(item.mods).map(slot => item.mods[slot]).filter(one => one) : []
// Weapon without modules. Clothing and modules stay as they are
export function bare(item) {
    if (item.k !== "w" || !partsIn(item).length) return item
    const mods = {}
    for (const slot of Object.keys(item.mods)) mods[slot] = null
    return Object.assign({}, item, { mods })
}
const mended = item => item.k === "m" ? item : Object.assign({}, item, { dur: durMaxOf(item) })
// Values depend only on the content of the key and are cached, because lists ask for them several times for every piece
let worths = {}, worthsKept = 0
function remembered(kind, item, reckon) {
    const key = kind + [item.k, item.base, item.lv, item.rar, item.dur, item.uq || "", item.leg || "", item.aff.join("/")].join(":")
    if (worths[key] === undefined) {
        if (worthsKept >= 900) { worths = {}; worthsKept = 0 }
        worths[key] = reckon(bare(item))
        worthsKept++
    }
    return worths[key]
}
// Value without attached modules: the way the piece is right now, and at full durability
export const worthOf = item => item.k === "m" ? valueOf(item) : remembered("w", item, valueOf)
export const fullWorth = item => item.k === "m" ? valueOf(item) : remembered("f", item, one => valueOf(mended(one)))

// Level that goods and forge are based on: your own, after the last level that of the deepest Gray area
export const gearLevel = state => state.hero.level < LEVEL_CAP ? state.hero.level : clamp(ZONE_GEAR.base + ZONE_GEAR.per * (state.world.zone || 0), LEVEL_CAP, LV_MAX)
export const forgeLevel = state => Math.min(gearLevel(state), SMITH_LEVEL[stageOf(state.base, "schmiede")])
export const craftLevel = state => Math.min(gearLevel(state) + perk(state.base, "craftLv"), SMITH_LEVEL[stageOf(state.base, "schmiede")], LV_MAX)

// ---- Materials

const GEAR_MIX = { wacht: "platte", strahlen: "gummi", keiler: "leder", mechaniker: "leder", laeufer: "stoff" }
const OWN_MIX = { t_leder: "leder", k_schweiss: "platte", t_mesh: "gummi", r_gestell: "platte", h_fingerlos: "leder", s_turn: "stoff" }
const MOD_MIX = { optik: "klein", lauf: "schuss", griff: "leder", magazin: "schuss", schaft: "leder", gehaeuse: "platte", energie: "strom", spezial: "klein" }
function mixOf(item) {
    if (item.k === "m") return MOD_MIX[mod(item.base).slot]
    if (item.k === "g") { const base = gear(item.base); return OWN_MIX[base.id] || GEAR_MIX[base.set] || (base.slot === "zub" ? "klein" : "stoff") }
    const cls = weapon(item.base).cls
    return cls === "nah" ? "klinge" : cls === "improv" ? "bastel" : cls === "energie" || cls === "exper" ? "strom" : "schuss"
}
const makingLevel = item => item.k === "m" ? mod(item.base).from + MOD_TIER * (item.q - 1) : item.lv
function mixFor(item) {
    const lv = makingLevel(item)
    let tier = 0
    for (let i = 0; i < MIX_FROM.length; i++) if (lv >= MIX_FROM[i]) tier = i
    return MIX[mixOf(item)][tier]
}
// Distributes a value over materials, the most expensive first. Whatever is left over from rounding goes to the cheapest.
// down: never more than the value (dismantling)
function spread(value, mix, down) {
    const ids = Object.keys(mix).sort((a, b) => mat(b).value - mat(a).value || (a < b ? -1 : 1)), out = {}
    let sum = 0, left = value
    for (const id of ids) sum += mix[id]
    ids.forEach((id, i) => {
        const price = mat(id).value, n = i === ids.length - 1 ? (down ? Math.floor(left / price) : Math.ceil(left / price)) : down ? Math.floor(value * mix[id] / sum / price) : Math.round(value * mix[id] / sum / price)
        if (n > 0) { out[id] = n; left -= n * price }
    })
    return out
}

// ---- Costs

// Safeguard: whoever sells the increase gain in the best possible way still has less than before
function settle(cost, gain) {
    const have = cost.money + TRADE.sellMax * matWorth(cost.mats), need = TRADE.sellMax * CRAFT.floor * gain
    return have < need ? { money: cost.money + Math.ceil(need - have), mats: cost.mats } : cost
}
const share = (percent, max) => 1 - clamp(percent, 0, max) / 100
// Discount on a finished bill: no line ever becomes more expensive than without it. Whatever a line discounts too much or too little when rounding
// is balanced by the next cheaper one and finally by the tokens, so that the discount arrives even for small amounts
function cheapen(cost, part) {
    if (part >= 1) return cost
    const mats = {}
    let over = 0
    for (const id of Object.keys(cost.mats).sort((a, b) => mat(b).value - mat(a).value || (a < b ? -1 : 1))) {
        const price = mat(id).value, want = cost.mats[id] * price * part + over, n = clamp(Math.round(want / price), 0, cost.mats[id])
        if (n > 0) mats[id] = n
        over = want - n * price
    }
    return { money: clamp(Math.round(cost.money * part + over), Math.min(1, cost.money), cost.money), mats }
}
function costFor(total, item, percent, gain) {
    return settle(cheapen({ money: Math.ceil(total * CRAFT.money), mats: spread(total * (1 - CRAFT.money), mixFor(item), false) }, share(percent, CRAFT.discountMax)), gain)
}
// Sample of a new item, without affixes
const SCRATCH = () => ({ rng: 1, nextId: 1 })
const patternOf = (kind, base, lv, rar) => {
    if (kind === "m") return makeMod(SCRATCH(), { base, q: rar })
    const made = kind === "w" ? makeWeapon(SCRATCH(), { base, lv, rar }) : makeGear(SCRATCH(), { base, lv, rar })
    made.aff = []
    made.leg = null
    return made
}
export function craftCost(base, item) {
    const value = fullWorth(item)
    return item.k === "m" ? costFor(value * CRAFT.modMarkup, item, perk(base, "mod"), value) : costFor(value * CRAFT.markup, item, perk(base, item.k === "w" ? "weapon" : "gear"), value)
}
// Raise by n levels. The cost of each level rises with the upgrades so far.
export function raiseCost(base, item, n) {
    const now = fullWorth(item), then = fullWorth(Object.assign({}, item, { lv: item.lv + n }))
    let factor = 0
    for (let i = 0; i < n; i++) factor += 1 + Math.min(CRAFT.raiseWearMax, CRAFT.raiseWear * ((item.up || 0) + i))
    return costFor((then - now) * CRAFT.raise * factor / n, Object.assign({}, item, { lv: item.lv + n }), perk(base, "raise"), then - now)
}
export const rerollCost = (base, item) => costFor(fullWorth(item) * CRAFT.reroll, item, 0, 0)
export function refineCost(base, item) {
    const gain = fullWorth(Object.assign({}, item, { rar: item.rar + 1 })) - fullWorth(item), cost = costFor(gain * CRAFT.refine, item, perk(base, "refine"), gain), mats = Object.assign({}, cost.mats)
    for (const id of Object.keys(CRAFT.refineMats)) mats[id] = (mats[id] || 0) + CRAFT.refineMats[id]
    return { money: cost.money, mats }
}
export function fuseCost(base, item) {
    const value = fullWorth(Object.assign({}, item, { q: item.q + 1 }))
    return settle({ money: Math.ceil(value * CRAFT.fuse * share(perk(base, "mod"), CRAFT.discountMax)), mats: {} }, value - FUSE_N * fullWorth(item))
}
export const repairCut = (state, all) => clamp((all.rep || 0) + SMITH_REPAIR[stageOf(state.base, "schmiede")] + perk(state.base, "repair"), 0, CRAFT.repairMax)
export function repairCost(item, cut) {
    const max = durMaxOf(item), lost = max > 0 ? 1 - clamp(item.dur / max, 0, 1) : 0
    return { money: lost <= 0 ? 0 : Math.max(1, Math.ceil(fullWorth(item) * lost * CRAFT.repair * CRAFT.repairRare[item.rar] * share(cut, CRAFT.repairMax))), mats: {} }
}
// Consumables and ammunition per batch
const isMed = id => MED_AT[id] !== undefined
export function useCost(base, id) {
    const rule = USE_CRAFT[id]
    return settle(cheapen({ money: rule.money, mats: rule.mats }, share(isMed(id) ? perk(base, "med") : 0, CRAFT.discountMax)), useWorth(id))
}
export const ammoYield = (base, id) => Math.round(AMMO_CRAFT[id].n * (1 + perk(base, "ammoMore") / 100))
export const ammoCost = (base, id) => settle({ money: AMMO_CRAFT[id].money, mats: AMMO_CRAFT[id].mats }, ammoWorth(id) * ammoYield(base, id))

const times = (cost, n) => { const mats = {}; for (const id of Object.keys(cost.mats)) mats[id] = cost.mats[id] * n; return { money: cost.money * n, mats } }
const listed = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]
export const coins = n => plural(n, "Marke", "Marken")
// "" or what is missing to pay
export function shortOf(goods, cost) {
    const gaps = MATS.filter(one => (cost.mats[one.id] || 0) > (goods.mats[one.id] || 0)).map(one => { const n = cost.mats[one.id] - (goods.mats[one.id] || 0); return thousands(n) + " " + matWord(one.id, n) })
    if (cost.money > goods.money) gaps.unshift(coins(cost.money - goods.money))
    return gaps.length ? (gaps.length === 1 && gaps[0].indexOf("1 ") === 0 ? "Dir fehlt " : "Dir fehlen ") + listed(gaps) + "." : ""
}
export function pay(goods, cost) {
    goods.money -= cost.money
    for (const id of Object.keys(cost.mats)) { goods.mats[id] -= cost.mats[id]; if (!goods.mats[id]) delete goods.mats[id] }
}
export const give = (into, id, n) => { if (n > 0) into[id] = (into[id] || 0) + n }
// Costs for display: lines [{ id, name, need, have, ok, art }], ok, missing
export function costView(goods, cost) {
    const lines = cost.money > 0 ? [{ id: "marken", name: "Marken", need: cost.money, have: goods.money, ok: goods.money >= cost.money, art: "dinge/marken.png" }] : []
    for (const one of MATS) if (cost.mats[one.id]) lines.push({ id: one.id, name: one.name, need: cost.mats[one.id], have: goods.mats[one.id] || 0, ok: (goods.mats[one.id] || 0) >= cost.mats[one.id], art: "dinge/mat_" + one.id + ".png" })
    const missing = shortOf(goods, cost)
    return { lines, ok: !missing, missing, text: lines.map(one => thousands(one.need) + " " + one.name).join(", ") || "Kostet nichts" }
}

// ---- Dismantling

export function salvageShare(state, all) {
    return clamp(SALVAGE.base * (1 + ((all.zerlegen || 0) + SHOP_SALVAGE[stageOf(state.base, "werkstatt")] + perk(state.base, "salvage")) / 100), 0, SALVAGE.max)
}
// Condition and wear do not matter: scrap is scrap
export function salvageOf(state, item, all) {
    const part = salvageShare(state, all || heroStats(state, { weapons: false }).all), mats = {}, core = bare(item)
    let value = fullWorth(core) * part / 100
    if (item.k !== "m" && item.rar >= 4 && item.lv >= SALVAGE.crystalFrom && value >= mat("tonkristall").value) { mats.tonkristall = 1; value -= mat("tonkristall").value }
    const rest = spread(value, mixFor(item), true)
    for (const id of Object.keys(rest)) give(mats, id, rest[id])
    if (!Object.keys(mats).length) mats[cheapest(mixFor(item))] = 1
    return { mats, mods: partsIn(item), rounds: item.k === "w" ? item.rounds : 0, ammo: item.k === "w" ? weapon(item.base).ammo : null }
}
function cheapest(mix) { return Object.keys(mix).sort((a, b) => mat(a).value - mat(b).value || (a < b ? -1 : 1))[0] }

// ---- Blueprints

export function learnPlan(d, id, out) {
    if (!plan(id) || d.base.known.indexOf(id) >= 0) return false
    d.base.known.push(id)
    if (out) out.push({ kind: "bauplan", id, text: "Bauplan «" + plan(id).name + "»: " + listed(opensNames(plan(id))) + "." })
    return true
}

// ---- Searching and storing

// Item in storage or worn: { item, put(next), worn: slot | "" } or null
export function placeOf(d, id) {
    for (const slot of EQUIP) if (d.hero.equip[slot] && d.hero.equip[slot].id === id) return { item: d.hero.equip[slot], worn: slot, put: next => { d.hero.equip[slot] = next } }
    const items = d.stash.items
    for (let i = 0; i < items.length; i++) if (items[i].id === id) return { item: items[i], worn: "", put: next => { items[i] = next } }
    return null
}
const GONE = "Das hast du nicht mehr."
export const FULL = "Das Lager ist voll. Verkaufe oder zerlege zuerst etwas."
const isFull = state => state.stash.items.length >= storeSize(state.base)
// Takes items out of storage, modules and rounds stay there. Returns the reason or the list
export function takeOut(d, ids, what) {
    if (!Array.isArray(ids) || !ids.length) return "Wähle zuerst etwas aus."
    const items = [], seen = {}, before = d.stash.items.length
    for (const id of ids) {
        const place = seen[id] ? null : placeOf(d, id)
        if (!place) return GONE
        if (place.worn) return quoted(place.item) + " trägst du gerade. Leg es zuerst ab."
        if (place.item.fav) return quoted(place.item) + " ist ein Liebling. Heb die Markierung auf, wenn du es " + what + " willst."
        seen[id] = true
        items.push(place.item)
    }
    const kept = d.stash.items.filter(one => !seen[one.id])
    for (const item of items) for (const part of partsIn(item)) kept.push(part)
    if (kept.length > before && kept.length > storeSize(d.base)) return "Für die abgebauten Module fehlen " + (kept.length - storeSize(d.base)) + " Plätze im Lager."
    d.stash.items = kept
    for (const item of items) if (item.k === "w" && weapon(item.base).ammo) give(d.goods.ammo, weapon(item.base).ammo, item.rounds)
    return items
}
// "" or the sentence with which takeOut would reject this selection. Changes nothing
export function takeOutReason(state, ids, what) {
    const got = takeOut({ hero: state.hero, base: state.base, stash: { items: state.stash.items.slice() }, goods: { ammo: Object.assign({}, state.goods.ammo) } }, ids, what)
    return typeof got === "string" ? got : ""
}
// Freshly forged weapons are empty. They are loaded from your own supplies.
function loaded(d, item) {
    const base = weapon(item.base), n = base.ammo ? Math.min(base.mag, d.goods.ammo[base.ammo] || 0) : 0
    if (n > 0) { d.goods.ammo[base.ammo] -= n; if (!d.goods.ammo[base.ammo]) delete d.goods.ammo[base.ammo] }
    return Object.assign({}, item, { rounds: n })
}

// ---- What is possible and what is not

// Entry of a table, only for real ids. Protects against words like "constructor" that every object knows
export const lookUp = (find, id) => { const one = typeof id === "string" ? find(id) : null; return one && one.id === id ? one : null }
const needStage = (state, id, at) => stageOf(state.base, id) >= at ? "" : room(id).name + ", Ausbau " + at + " nötig."
function tableOf(kind, base) { return kind === "m" ? lookUp(mod, base) : kind === "w" ? lookUp(weapon, base) : kind === "g" ? lookUp(gear, base) : null }
function craftBlocked(state, kind, base, rar) {
    const table = tableOf(kind, base)
    if (!table) return "Das kennt hier niemand."
    if (kind === "m") {
        if (!isWhole(rar, 1, 5)) return "Wähle eine Güte."
        const at = MOD_CRAFT_Q.findIndex(q => q >= rar)
        if (at < 0) return "Diese Güte entsteht nur beim Verbinden oder draussen."
        const refused = needStage(state, "werkstatt", at) || planReason(state.base.known, kind, base)
        return refused || (table.from > gearLevel(state) ? "Dafür fehlt dir noch Erfahrung: ab Stufe " + table.from + "." : "")
    }
    if (!isWhole(rar, 0, 4)) return "Wähle eine Ausführung."
    const at = SMITH_RARITY.findIndex(one => one >= rar)
    if (at < 0) return RARITIES[rar].name + " schmiedet niemand. So etwas findet man, oder man hebt es."
    const refused = needStage(state, "schmiede", at) || planReason(state.base.known, kind, base)
    return refused || (table.from > craftLevel(state) ? (table.from > gearLevel(state) ? "Dafür fehlt dir noch Erfahrung: ab Stufe " + table.from + "." : "Die Schmiede schafft erst Stufe " + craftLevel(state) + ", nötig ist " + table.from + ".") : "")
}
// On a few small accessories a single level is lost in rounding. Nobody should pay for that
const grows = (item, n, all) => compareItems(Object.assign({}, item, { lv: Math.min(LV_MAX, item.lv + n) }), item, all).some(one => one.better !== 0)
function firstGrowth(item, most, all) {
    for (let n = 1; n <= most; n++) if (grows(item, n, all)) return n
    return 0
}
function raiseBlocked(state, item, n, all) {
    if (item.k === "m") return "Module hebt man nicht, man verbindet sie."
    const refused = needStage(state, "schmiede", 1)
    if (refused) return refused
    const top = forgeLevel(state)
    if (item.lv + n <= top) {
        if (grows(item, n, all)) return ""
        const first = firstGrowth(item, Math.min(RAISE_LOOK, top - item.lv), all)
        return first ? "Zu wenig für einen Unterschied. Erst " + first + " Stufen auf einmal bringen hier etwas." : "Eine höhere Stufe ändert an diesem Stück nichts."
    }
    if (top < gearLevel(state)) return "Mehr als Stufe " + top + " schafft die Schmiede nicht. Bau sie aus."
    return item.lv >= top ? "Höher als deine eigene Stufe lässt sich nichts heben." : "Bis zu deiner Stufe fehlen nur noch " + (top - item.lv) + "."
}
const rerollBlocked = (state, item, at) => item.k === "m" ? "Module haben keine Zusätze." : needStage(state, "schmiede", REROLL_AT) || (!item.aff.length ? "Hier gibt es keinen Zusatz." : isWhole(at, 0, item.aff.length - 1) ? "" : "Wähle einen Zusatz.")
function refineBlocked(state, item) {
    if (item.k === "m") return "Module werden durch Verbinden besser."
    if (item.uq) return "Daran ist nichts zu verbessern. Es ist einzigartig."
    if (item.rar >= REFINE_MAX) return "Seltener als " + RARITIES[REFINE_MAX].name + " wird nichts."
    return item.refined ? "Dieses Stück wurde schon einmal gehoben. Ein zweites Mal hält das Metall nicht aus." : needStage(state, "schmiede", REFINE_AT)
}
function repairBlocked(state, item) {
    const max = durMaxOf(item)
    return item.k === "m" || !max ? "Das nutzt sich nicht ab." : needStage(state, "schmiede", 1) || (item.dur >= max ? quoted(item) + " ist in Ordnung." : "")
}
function useBlocked(state, id) {
    if (!lookUp(use, id) && !lookUp(ammoOf, id)) return "Das kennt hier niemand."
    if (AMMO_CRAFT[id]) return perk(state.base, "ammo") ? "" : "Dazu fehlt die Forschung «Patronenpresse»."
    if (!USE_CRAFT[id]) return "«" + (use(id) || ammoOf(id)).name + "» lässt sich hier nicht herstellen."
    return isMed(id) ? needStage(state, "kranken", MED_AT[id]) : needStage(state, "werkstatt", TOOL_AT[id])
}
const fuseTop = state => MOD_FUSE_Q[stageOf(state.base, "werkstatt")]
function fuseBlocked(state, item) {
    if (item.k !== "m") return "Verbinden lassen sich nur Module."
    if (item.q >= 5) return "Besser als «" + QUALITIES[4] + "» wird kein Modul."
    return item.q + 1 <= fuseTop(state) ? "" : room("werkstatt").name + ", Ausbau " + MOD_FUSE_Q.findIndex(q => q >= item.q + 1) + " nötig."
}

// ---- Affixes: what is possible (same conditions as when rolling in gegenstand.mjs)

function poolOf(item) {
    const isWeapon = item.k === "w", base = isWeapon ? weapon(item.base) : gear(item.base), on = isWeapon ? "w" : base.slot === "zub" ? "z" : "g", taken = item.aff.map(one => one[0])
    return AFFIXES.filter(one => one.on === on && taken.indexOf(one.id) < 0 && (!isWeapon || ((!one.only || one.only.indexOf(base.cls) >= 0) && !(one.stat === "range" && (base.cls === "nah" || base.range === 1 || base.range >= 9)) && !(base.trait === "ton" && ["acc", "crit", "critd"].indexOf(one.stat) >= 0))))
}
// Range of an affix at this level. upper: percent of the range still possible after "Second glance"
function rangeOf(rule, lv, upper) {
    const up = isGood(rule.stat, 1), width = rule.hi - rule.lo, cut = upper ? width * (1 - upper / 100) : 0, lo = up ? rule.lo + cut : rule.lo, hi = up ? rule.hi : rule.hi - cut
    return [lo, hi].map(value => round1(round1(value) * (1 + rule.grow * (lv - 1))))
}
function rangeText(rule, lv, upper) {
    const ends = rangeOf(rule, lv, upper), low = isGood(rule.stat, 1) ? ends[0] : ends[1], high = isGood(rule.stat, 1) ? ends[1] : ends[0], unit = stat(rule.stat).unit
    const number = value => (value > 0 ? "+" : value < 0 ? "−" : "±") + comma(Math.abs(value))
    return low === high ? statText(rule.stat, low) : number(low) + " bis " + number(high) + (unit === "%" ? " %" : unit) + " " + stat(rule.stat).name
}
export const affixChoices = (item, upper) => poolOf(item).map(one => ({ id: one.id, name: one.name, text: rangeText(one, item.lv, upper) }))
// "Second glance": the value moves into the upper part of its range
function sharpened(pair, upper) {
    const rule = AFFIXES.filter(one => one.id === pair[0])[0], width = rule.hi - rule.lo
    if (!upper || !width) return pair
    const up = isGood(rule.stat, 1), at = up ? (pair[1] - rule.lo) / width : (rule.hi - pair[1]) / width, next = 1 - upper / 100 + at * upper / 100
    return [pair[0], round1(up ? rule.lo + width * next : rule.hi - width * next)]
}

// ---- Actions

const made = (d, item, out, text) => {
    d.stash.items.push(item)
    out.push({ kind: "hergestellt", item, n: 1, text })
}
function buildItem(kind) {
    return (d, action, out) => {
        const rar = action.rar === undefined ? 0 : action.rar, refused = craftBlocked(d, kind, action.base, rar)
        if (refused) return refused
        if (isFull(d)) return FULL
        const cost = craftCost(d.base, patternOf(kind, action.base, craftLevel(d), rar)), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        const wish = { base: action.base, lv: craftLevel(d), rar }, item = kind === "w" ? loaded(d, makeWeapon(d, wish)) : makeGear(d, wish)
        made(d, item, out, quoted(item) + " ist fertig, Stufe " + item.lv + ".")
    }
}
const act = (parts, run) => ({ parts, run(d, action, out) { return busy(d) || run(d, action, out) } })
const ALL = ["hero", "stash", "goods"]
export const ACTIONS = {
    "werk.waffe": act(["stash", "goods"], buildItem("w")),
    "werk.teil": act(["stash", "goods"], buildItem("g")),
    "werk.modul": act(["stash", "goods"], (d, action, out) => {
        const refused = craftBlocked(d, "m", action.base, action.q)
        if (refused) return refused
        if (isFull(d)) return FULL
        const cost = craftCost(d.base, patternOf("m", action.base, 1, action.q)), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        const item = makeMod(d, { base: action.base, q: action.q })
        made(d, item, out, quoted(item) + " ist fertig, " + QUALITIES[item.q - 1] + ".")
    }),
    "werk.verbinden": act(["stash", "goods"], (d, action, out) => {
        const ids = action.ids
        if (!Array.isArray(ids) || ids.length !== FUSE_N) return "Zum Verbinden brauchst du genau " + FUSE_N + " Module."
        const parts = ids.map(id => d.stash.items.filter(one => one.id === id)[0])
        if (parts.some(one => !one) || ids.some((id, i) => ids.indexOf(id) !== i)) return GONE
        const first = parts[0], refused = fuseBlocked(d, first)
        if (refused) return refused
        if (parts.some(one => one.k !== "m" || one.base !== first.base || one.q !== first.q)) return "Verbinden lassen sich nur " + FUSE_N + " gleiche Module gleicher Güte."
        if (parts.some(one => one.fav)) return quoted(first) + " ist ein Liebling. Heb die Markierung auf, wenn du es verbinden willst."
        const cost = fuseCost(d.base, first), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        d.stash.items = d.stash.items.filter(one => ids.indexOf(one.id) < 0)
        const item = makeMod(d, { base: first.base, q: first.q + 1 })
        d.stash.items.push(item)
        out.push({ kind: "verbunden", item, n: 1, text: "Aus drei wird eins: " + quoted(item) + ", " + QUALITIES[item.q - 1] + "." })
    }),
    "werk.mittel": act(["goods"], (d, action, out) => {
        const id = action.id, n = action.n === undefined ? 1 : action.n, refused = useBlocked(d, id)
        if (refused) return refused
        if (!isWhole(n, 1, CRAFT_BATCH)) return "Zwischen 1 und " + CRAFT_BATCH + " auf einmal."
        const isAmmo = !!AMMO_CRAFT[id], cost = times(isAmmo ? ammoCost(d.base, id) : useCost(d.base, id), n), short = shortOf(d.goods, cost), count = isAmmo ? n * ammoYield(d.base, id) : n
        if (short) return short
        pay(d.goods, cost)
        give(isAmmo ? d.goods.ammo : d.goods.uses, id, count)
        out.push(isAmmo ? { kind: "hergestellt", ammo: id, n: count, text: thousands(count) + " " + ammoOf(id).name + " aus der Presse." } : { kind: "hergestellt", use: id, n: count, text: count + " × «" + use(id).name + "» hergestellt." })
    }),
    "werk.reparieren": act(ALL, (d, action, out) => {
        const cut = repairCut(d, heroStats(d, { weapons: false }).all)
        if (!action.alles) {
            const place = placeOf(d, action.id)
            if (!place) return GONE
            const refused = repairBlocked(d, place.item)
            if (refused) return refused
            const cost = repairCost(place.item, cut), short = shortOf(d.goods, cost)
            if (short) return short
            pay(d.goods, cost)
            place.put(mended(place.item))
            out.push({ kind: "repariert", n: 1, money: cost.money, text: quoted(place.item) + " ist wieder ganz." })
            return
        }
        const refused = needStage(d, "schmiede", 1), list = refused ? [] : damagedOf(d, action.alles === "lager")
        if (refused || !list.length) return refused || "Es gibt nichts zu reparieren."
        const cost = { money: list.reduce((n, one) => n + repairCost(one, cut).money, 0), mats: {} }, short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        for (const one of list) placeOf(d, one.id).put(mended(one))
        out.push({ kind: "repariert", n: list.length, money: cost.money, text: plural(list.length, "Stück", "Stücke") + " repariert für " + coins(cost.money) + "." })
    }),
    "werk.heben": act(ALL, (d, action, out) => {
        const place = placeOf(d, action.id), n = action.n === undefined ? 1 : action.n
        if (!place) return GONE
        if (!isWhole(n, 1, LV_MAX)) return "Wähle, um wie viele Stufen."
        const refused = raiseBlocked(d, place.item, n, heroStats(d).all)
        if (refused) return refused
        const cost = raiseCost(d.base, place.item, n), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        const next = Object.assign({}, raiseLevel(place.item, place.item.lv + n), { up: (place.item.up || 0) + n })
        place.put(next)
        out.push({ kind: "gehoben", id: next.id, lv: next.lv, n, text: quoted(next) + " ist jetzt Stufe " + next.lv + "." })
    }),
    "werk.zusatz": act(ALL, (d, action, out) => {
        const place = placeOf(d, action.id)
        if (!place) return GONE
        const refused = rerollBlocked(d, place.item, action.at)
        if (refused) return refused
        const cost = rerollCost(d.base, place.item), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        const upper = perk(d.base, "reroll"), next = copy(rerollAffix(d, place.item, action.at))
        next.aff[action.at] = sharpened(next.aff[action.at], upper)
        place.put(next)
        const line = itemView(next).affixes[action.at]
        out.push({ kind: "neugewuerfelt", id: next.id, at: action.at, affix: line.id, text: "Neuer Zusatz: " + line.text + "." })
    }),
    "werk.seltenheit": act(ALL, (d, action, out) => {
        const place = placeOf(d, action.id)
        if (!place) return GONE
        const refused = refineBlocked(d, place.item)
        if (refused) return refused
        const cost = refineCost(d.base, place.item), short = shortOf(d.goods, cost)
        if (short) return short
        pay(d.goods, cost)
        const next = Object.assign({}, raiseRarity(d, place.item), { refined: true })
        place.put(next)
        out.push({ kind: "veredelt", id: next.id, rar: next.rar, text: quoted(next) + " ist jetzt " + RARITIES[next.rar].name + "." })
    }),
    "werk.zerlegen": act(["stash", "goods"], (d, action, out) => {
        const all = heroStats(d, { weapons: false }).all, items = takeOut(d, action.ids, "zerlegen")
        if (typeof items === "string") return items
        const mats = {}
        for (const item of items) { const got = salvageOf(d, item, all).mats; for (const id of Object.keys(got)) give(mats, id, got[id]) }
        for (const id of Object.keys(mats)) give(d.goods.mats, id, mats[id])
        out.push({ kind: "zerlegt", n: items.length, mats, text: (items.length === 1 ? quoted(items[0]) : plural(items.length, "Stück", "Stücke")) + " zerlegt: " + matsText(mats) + "." })
    })
}
export function matsText(mats) { return MATS.filter(one => mats[one.id]).map(one => thousands(mats[one.id]) + " " + matWord(one.id, mats[one.id])).join(", ") }

// ---- Lists for repairing, combining, clearing out

const worn = state => EQUIP.map(slot => state.hero.equip[slot]).filter(one => one)
const isDamaged = item => item.k !== "m" && durMaxOf(item) > 0 && item.dur < durMaxOf(item)
function damagedOf(state, store) { return (store ? state.stash.items : worn(state)).filter(isDamaged) }
const percent = item => { const max = durMaxOf(item); return max > 0 ? Math.round(item.dur / max * 100) : 100 }
// Repair of everything worn, in short: { n, money, can, worst: pieces below half durability }. s: heroStats, if already computed
export function wornRepair(state, s) {
    const cut = repairCut(state, (s || heroStats(state, { weapons: false })).all), list = damagedOf(state, false), money = list.reduce((n, one) => n + repairCost(one, cut).money, 0)
    return { n: list.length, money, worst: list.filter(one => one.dur < durMaxOf(one) / 2).length, can: list.length > 0 && money <= state.goods.money && !busy(state) && stageOf(state.base, "schmiede") > 0 }
}
// Repair list: worn pieces first, then storage, each with the worst first
export function repairView(state) {
    const all = heroStats(state, { weapons: false }).all, cut = repairCut(state, all), refused = busy(state) || needStage(state, "schmiede", 1)
    const rows = list => list.map(item => { const money = repairCost(item, cut).money; return { id: item.id, title: itemName(item), rarity: rarityOf(item), percent: percent(item), money, can: !refused && money <= state.goods.money, art: artOf(item) } }).sort((a, b) => a.percent - b.percent || a.id - b.id)
    const group = (list, id, name) => { const sum = list.reduce((n, one) => n + one.money, 0), short = shortOf(state.goods, { money: sum, mats: {} }); return { id, name, rows: list, money: sum, can: !refused && list.length > 0 && !short, reason: refused || (list.length ? short : "Alles in Ordnung.") } }
    return { cut, cutText: cut ? comma(cut) + " % günstiger als sonst" : "", worn: group(rows(damagedOf(state, false)), "getragen", "Getragen"), store: group(rows(damagedOf(state, true)), "lager", "Im Lager"), reason: refused }
}
function artOf(item) { return (item.k === "w" ? "waffen/k/" : "dinge/") + item.base + ".png" }
// Identical modules that can be combined. Favorites do not count
function sameMods(state) {
    const groups = {}
    for (const one of state.stash.items) if (one.k === "m" && !one.fav && one.q < 5) { const key = one.base + ":" + one.q; (groups[key] = groups[key] || []).push(one) }
    return groups
}
// In short: { n: groups that can be done right away, best: { title, quality, to } of the best one or null }
export function fuseHint(state) {
    const groups = sameMods(state), ready = busy(state) ? [] : Object.keys(groups).map(key => groups[key]).filter(list => list.length >= FUSE_N && !fuseBlocked(state, list[0]) && !shortOf(state.goods, fuseCost(state.base, list[0]))).map(list => list[0]).sort((a, b) => b.q - a.q || a.id - b.id)
    return { n: ready.length, best: ready.length ? { title: itemName(ready[0]), quality: QUALITIES[ready[0].q - 1], to: QUALITIES[ready[0].q] } : null }
}
export function fuseView(state) {
    const groups = sameMods(state), out = []
    for (const key of Object.keys(groups)) {
        const list = groups[key], first = list[0], cost = fuseCost(state.base, first), next = Object.assign({}, first, { q: first.q + 1 }), refused = busy(state) || fuseBlocked(state, first) || (list.length < FUSE_N ? "Es fehlen noch " + (FUSE_N - list.length) + "." : "") || shortOf(state.goods, cost)
        out.push({ base: first.base, q: first.q, title: itemName(first), quality: QUALITIES[first.q - 1], n: list.length, ids: list.slice(0, FUSE_N).map(one => one.id), to: { q: next.q, quality: QUALITIES[next.q - 1], rarity: rarityOf(next), text: modText(next) }, now: modText(first), cost: costView(state.goods, cost), can: !refused, reason: refused, art: artOf(first) })
    }
    out.sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0) || b.n - a.n || b.q - a.q || (a.title < b.title ? -1 : 1))
    return { top: fuseTop(state), topName: QUALITIES[Math.max(1, fuseTop(state)) - 1], groups: out, ready: out.filter(one => one.can).length }
}
// What can be dismantled or sold without regret: at most Unusual, not a favorite, in no loadout and weaker than what is worn in the same slot.
// Modules: at most Solid and present at least six times, three identical ones remain for combining
export function clutterOf(state, s) {
    const kept = {}, all = (s || heroStats(state)).all, best = {}, count = {}, ids = []
    for (const set of state.stash.loadouts) if (set) for (const slot of Object.keys(set.uids)) if (set.uids[slot]) kept[set.uids[slot]] = true
    const power = slot => { if (best[slot] === undefined) best[slot] = state.hero.equip[slot] ? powerOf(state.hero.equip[slot], all) : -1; return best[slot] }
    for (const one of state.stash.items) {
        if (one.fav || kept[one.id]) continue
        if (one.k === "m") {
            const key = one.base + ":" + one.q
            count[key] = (count[key] || 0) + 1
            if (one.q <= 2 && count[key] > FUSE_N) ids.push(one.id)
            continue
        }
        if (one.rar > 1) continue
        const mine = powerOf(one, all)
        if (slotsFor(one).every(slot => power(slot) > mine)) ids.push(one.id)
    }
    return ids
}
export function salvageView(state, ids) {
    const all = heroStats(state, { weapons: false }).all, mats = {}, away = state.trip, items = (away ? away.items : state.stash.items).filter(one => ids.indexOf(one.id) >= 0)
    let mods = 0
    for (const item of items) { const got = salvageOf(state, item, all); mods += got.mods.length; for (const id of Object.keys(got.mats)) give(mats, id, got.mats[id]) }
    const reason = !away ? busy(state) || takeOutReason(state, ids, "zerlegen") : state.battle ? busy(state) : !items.length ? "Das hast du nicht bei dir." : items.some(one => one.fav) ? "Das Stück ist als Liebling geschützt." : ""
    return {
        n: items.length, mats: MATS.filter(one => mats[one.id]).map(one => ({ id: one.id, name: one.name, n: mats[one.id], art: "dinge/mat_" + one.id + ".png" })), text: matsText(mats) || "–", share: comma(salvageShare(state, all)) + " % des Werts, egal wie abgenutzt",
        mods, note: mods ? plural(mods, "Modul kommt", "Module kommen") + (away ? " in den Rucksack." : " zurück ins Lager.") : "", can: !reason, reason
    }
}

// ---- Recipes

const KIND_NAMES = { w: "Waffen", g: "Kleidung und Zubehör", m: "Module", use: "Mittel", ammo: "Munition" }
const groupsOf = kind => kind === "w" ? CLASSES.map(one => ({ id: one.id, name: one.many })) : kind === "g" ? GEAR_SLOTS : kind === "m" ? SLOTS : []
const groupOf = (kind, base) => kind === "w" ? weapon(base).cls : kind === "g" ? gear(base).slot : kind === "m" ? mod(base).slot : ""
const groupName = (kind, base) => { for (const one of groupsOf(kind)) if (one.id === groupOf(kind, base)) return kind === "w" ? weaponClass(one.id).name : one.name; return "" }
// List of all recipes of one kind. wish: { kind: "w"|"g"|"m"|"use"|"ammo", group: weapon class or slot, known: true only known ones }
// rows: { kind, base, name, group, text, from, known, plan, reason, state: "bereit"|"teuer"|"zu", n: stock for consumables }
export function recipesView(state, wish) {
    const kind = KIND_NAMES[wish.kind] ? wish.kind : "m", rows = []
    if (kind === "use" || kind === "ammo") {
        const ids = kind === "ammo" ? AMMO.map(one => one.id) : USES.map(one => one.id).filter(id => USE_CRAFT[id])
        for (const id of ids) {
            const reason = useBlocked(state, id), cost = kind === "ammo" ? ammoCost(state.base, id) : useCost(state.base, id)
            rows.push({ kind, base: id, name: kind === "ammo" ? ammoOf(id).name : use(id).name, group: kind === "ammo" ? "Patronenpresse" : isMed(id) ? room("kranken").name : room("werkstatt").name, text: kind === "ammo" ? ammoYield(state.base, id) + " Schuss je Durchgang" : use(id).text, from: 1, known: !reason, plan: null, reason, state: reason ? "zu" : shortOf(state.goods, cost) ? "teuer" : "bereit", n: (kind === "ammo" ? state.goods.ammo[id] : state.goods.uses[id]) || 0, art: kind === "ammo" ? "dinge/ammo_" + id + ".png" : "dinge/" + id + ".png" })
        }
        return { kind, name: KIND_NAMES[kind], groups: [], rows, ready: rows.filter(one => one.state === "bereit").length }
    }
    const low = kind === "m" ? 1 : 0
    for (const one of makeable(kind)) {
        if (wish.group && groupOf(kind, one.id) !== wish.group) continue
        const reason = craftBlocked(state, kind, one.id, low), known = !planReason(state.base.known, kind, one.id), needs = planOf(kind, one.id)
        if (wish.known && !known) continue
        const cost = reason ? null : craftCost(state.base, patternOf(kind, one.id, craftLevel(state), low))
        rows.push({ kind, base: one.id, name: one.name, group: groupName(kind, one.id), text: one.text, from: one.from, known, plan: known ? null : plan(needs).name, reason, state: reason ? "zu" : shortOf(state.goods, cost) ? "teuer" : "bereit", n: 0, art: artOf({ k: kind, base: one.id }) })
    }
    // Qt sorts equal entries in any order, so in the end the position in the table always decides
    const rank = { bereit: 0, teuer: 1, zu: 2 }, order = {}
    rows.forEach((one, i) => { order[one.base] = i })
    rows.sort((a, b) => rank[a.state] - rank[b.state] || (b.known ? 1 : 0) - (a.known ? 1 : 0) || a.from - b.from || order[a.base] - order[b.base])
    return { kind, name: KIND_NAMES[kind], groups: groupsOf(kind).map(one => ({ id: one.id, name: one.name, chosen: one.id === wish.group })), rows, ready: rows.filter(one => one.state === "bereit").length }
}
// A recipe with costs and the exact result range. wish: { kind, base, rar | q | n }
// result: view (detail view of the sample without affixes), fixed (fixed lines), random (what chance determines)
export function recipeView(state, wish) {
    const kind = wish.kind
    if (kind === "use" || kind === "ammo") {
        const isAmmo = kind === "ammo", id = wish.base, one = lookUp(isAmmo ? ammoOf : use, id) && (isAmmo ? AMMO_CRAFT[id] : USE_CRAFT[id])
        if (!one) return null
        const n = clamp(wish.n || 1, 1, CRAFT_BATCH), single = isAmmo ? ammoCost(state.base, id) : useCost(state.base, id), cost = times(single, n), reason = busy(state) || useBlocked(state, id) || shortOf(state.goods, cost), made = isAmmo ? n * ammoYield(state.base, id) : n
        let most = 0
        while (most < CRAFT_BATCH && !shortOf(state.goods, times(single, most + 1))) most++
        return { kind, base: id, name: isAmmo ? ammoOf(id).name : use(id).name, text: isAmmo ? "" : use(id).text, n, most, have: (isAmmo ? state.goods.ammo[id] : state.goods.uses[id]) || 0, cost: costView(state.goods, cost), can: !reason, reason, result: { view: null, title: thousands(made) + " × " + (isAmmo ? ammoOf(id).name : use(id).name), random: [], note: "" }, choices: [], action: { type: "werk.mittel", id, n } }
    }
    const table = tableOf(kind, wish.base)
    if (!table) return null
    const isMod = kind === "m", level = clamp(craftLevel(state), 1, LV_MAX), at = isMod ? clamp(wish.q || 1, 1, 5) : clamp(wish.rar || 0, 0, 4), item = patternOf(kind, table.id, level, at), all = heroStats(state).all
    const cost = craftCost(state.base, item), reason = busy(state) || craftBlocked(state, kind, table.id, at) || (isFull(state) ? FULL : "") || shortOf(state.goods, cost), count = isMod ? 0 : RARITIES[at].affixes
    const ranks = isMod ? [1, 2, 3, 4] : [0, 1, 2, 3], needs = planOf(kind, table.id)
    return {
        kind, base: table.id, name: table.name, text: table.text, lv: isMod ? 0 : level, group: groupName(kind, table.id), plan: needs ? { id: needs, name: plan(needs).name, known: state.base.known.indexOf(needs) >= 0 } : null, cost: costView(state.goods, cost), can: !reason, reason,
        choices: ranks.map(one => { const refused = craftBlocked(state, kind, table.id, one); return { value: one, name: isMod ? QUALITIES[one - 1] : RARITIES[one].name, rarity: isMod ? rarityOf({ k: "m", q: one }) : RARITIES[one], chosen: one === at, open: !refused, reason: refused } }),
        result: {
            view: itemView(item, all), title: table.name + (isMod ? ", " + QUALITIES[at - 1] : ", Stufe " + level + ", " + RARITIES[at].name),
            random: count ? affixChoices(item, 0) : [], note: isMod ? "Das Ergebnis steht fest." : count ? plural(count, "Zusatz", "Zusätze") + " aus dieser Liste, zufällig gewählt. Alles andere steht fest." : "Das Ergebnis steht fest."
        },
        action: isMod ? { type: "werk.modul", base: table.id, q: at } : { type: kind === "w" ? "werk.waffe" : "werk.teil", base: table.id, rar: at }
    }
}

// ---- Forge: everything that is possible with one piece

export function forgeView(state, id) {
    const place = placeOf(state, id)
    if (!place) return null
    const item = place.item, s = heroStats(state), all = s.all, cut = repairCut(state, all), home = busy(state), isMod = item.k === "m", top = forgeLevel(state)
    const step = (cost, reason, extra) => { const short = shortOf(state.goods, cost), why = home || reason || short; return Object.assign({ cost: costView(state.goods, cost), can: !why, reason: why }, extra) }
    const none = { money: 0, mats: {} }
    // Raise: the smallest number of levels that changes something (almost always one), and as many as level and supplies allow
    const least = isMod ? 1 : firstGrowth(item, Math.min(RAISE_LOOK, top - item.lv), all) || 1
    let most = 1
    if (!isMod) while (most < top - item.lv && !shortOf(state.goods, raiseCost(state.base, item, most + 1))) most++
    const raise = n => { const refused = raiseBlocked(state, item, n, all), next = Object.assign({}, item, { lv: Math.min(LV_MAX, item.lv + n) }); return step(isMod || item.lv + n > LV_MAX ? none : raiseCost(state.base, item, n), refused, { n, lv: next.lv, rows: isMod || refused ? [] : compareItems(next, item, all).filter(one => one.better !== 0), action: { type: "werk.heben", id, n } }) }
    const refused = refineBlocked(state, item), upper = perk(state.base, "reroll"), got = salvageView(state, [id])
    return {
        view: itemView(item, all), worn: place.worn, wornName: place.worn ? slotName(place.worn) : "", up: item.up || 0, refined: !!item.refined,
        repair: isMod ? null : step(repairCost(item, cut), repairBlocked(state, item), { percent: percent(item), text: percent(item) + " % → 100 %", action: { type: "werk.reparieren", id } }),
        raise: isMod ? [] : (most > least ? [least, most] : [least]).map(raise), raiseTop: top,
        reroll: isMod ? null : { open: stageOf(state.base, "schmiede") >= REROLL_AT, reason: rerollBlocked(state, item, 0), slots: item.aff.length ? itemView(item, all).affixes.map(one => step(rerollCost(state.base, item), rerollBlocked(state, item, one.at), { at: one.at, text: one.text, best: one.best, action: { type: "werk.zusatz", id, at: one.at } })) : [], random: item.aff.length ? affixChoices(item, upper) : [] },
        refine: isMod || item.uq || item.rar >= REFINE_MAX ? { can: false, reason: refused, cost: costView(state.goods, none), random: [], legends: [], from: rarityOf(item), to: null, text: "", action: null } : step(refineCost(state.base, item), refused, refineResult(item, id)),
        salvage: { can: got.can, reason: got.reason, mats: got.mats, text: got.text, note: got.note, action: { type: "werk.zerlegen", ids: [id] } }
    }
}
function refineResult(item, id) {
    const to = RARITIES[item.rar + 1], more = Math.max(0, to.affixes - item.aff.length), strong = Math.round((RARITY.power[to.id] / RARITY.power[item.rar] - 1) * 100), base = item.k === "w" ? weapon(item.base) : gear(item.base)
    const legends = to.id < 4 || item.leg ? [] : LEGENDS.filter(one => one.on === (item.k === "w" ? "w" : base.slot === "zub" ? "z" : "g") && !(item.k === "w" && ((base.trait === "ton" && ["nachhall", "erste", "feder"].indexOf(one.id) >= 0) || (base.mag === 0 && ["ernte", "letzte"].indexOf(one.id) >= 0)))).map(one => ({ id: one.id, name: one.name, text: one.text }))
    return { from: RARITIES[item.rar], to, random: affixChoices(item, 0), legends, text: "+" + strong + " % Grundwerte" + (more ? ", " + plural(more, "Zusatz", "Zusätze") + " mehr" : "") + (legends.length ? ", eine legendäre Eigenheit" : "") + ". Geht nur einmal.", action: { type: "werk.seltenheit", id } }
}
// ---- Check of the supplies: "" or what is wrong. Never throws. Also applies to trip.goods.

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
const STORE = 1e9
// { id: count }, find looks up the id in its table
export const isAmounts = (map, find) => isMap(map) && Object.keys(map).every(id => !!lookUp(find, id) && isWhole(map[id], 0, STORE))
export function checkGoods(goods) {
    if (!isMap(goods)) return "Vorräte fehlen"
    if (!isWhole(goods.money, 0, STORE)) return "Marken ausserhalb der Grenzen"
    if (!isAmounts(goods.mats, mat)) return "Rohstoffe unlesbar"
    if (!isAmounts(goods.ammo, ammoOf)) return "Munition unlesbar"
    return isAmounts(goods.uses, use) ? "" : "Mittel unlesbar"
}

// Factor of the quality for the display "Advantages × 1.35"
