// Items: create, compute values, attach modules, compare, appraise.
// Everything here is pure: items are never modified, randomness comes only from the draft d passed in.
//
// Order of every weapon calculation:
//   base value of the weapon × level × rarity × (1 + sum of all damage percentages) × condition
//   The percentages and all other values add up from: affixes → modules with quality → quirk → unique → character.
//   Finally the limits from WEAPON_CAP apply. damageSteps() shows the same calculation line by line.
import { nextId, between, whole, chance, weighted, pick, clamp, comma, round1, isWhole } from "./kern.mjs"
import { STATS, stat, statText, valueText, isGood, addStats } from "./werte.mjs"
import { GROW, grow, RARITY, MOD_QUALITY, FIXED, LV_MAX } from "./balance/grund.mjs"
import { TRAIT, MOD_FX, LEGEND, UNIQUE, BROKEN, WEAPON_CAP, RANGE_OVER, MOD_CLASS, SPRING_AP, GEAR_STAT_GROW, EXPECT, WORTH, SITUATIONS, STAT_WEIGHT, STAT_CURVE, FX_WEIGHT, PRICE, ITEM_ROLL } from "./balance/gegenstand.mjs"
import { WEAPONS, CLASSES, DAMAGE, TRAITS, weapon, weaponClass, ammoOf } from "./data/waffen.mjs"
import { MODS, SLOTS, QUALITIES, MOD_FX as FX_TEXT, mod } from "./data/module.mjs"
import { GEAR, GEAR_SLOTS, SET_FX as SET_TEXT, gear, setOf } from "./data/ausruestung.mjs"
import { RARITIES, AFFIXES, LEGENDS, UNIQUES, affix, legend, unique } from "./data/besonderes.mjs"

const list = value => Array.isArray(value) ? value : []
const WEAPON_KEYS = STATS.filter(one => one.where === "w").map(one => one.id)
const STAT_AT = {}
STATS.forEach((one, i) => { STAT_AT[one.id] = i })
const isHeroStat = key => stat(key).where === "h"
// Modules that also give something to or take something from the player character. There are few.
const HERO_MODS = {}
for (const one of MODS) if (Object.keys(one.plus).concat(Object.keys(one.minus)).some(isHeroStat)) HERO_MODS[one.id] = true
// Existing values in the order of STATS
const ordered = stats => Object.keys(stats).filter(key => STAT_AT[key] !== undefined).sort((a, b) => STAT_AT[a] - STAT_AT[b])
const round2 = value => Math.round(value * 100) / 100
const slotName = id => { for (const one of SLOTS) if (one.id === id) return one.name; return "" }
// Weapons for the adjacent tile: melee weapons and the Scrap saw. They ignore cover and no bonus makes them longer.
const isClose = base => base.cls === "nah" || base.range === 1

// ---- Affixes

// aff stores the value at level 1. That way an affix grows along when the forge raises the level.
function affixValue(one, lv) {
    const rule = affix(one[0])
    return round1(one[1] * (1 + rule.grow * (lv - 1)))
}
function rollAffixValue(d, rule) {
    return rule.lo === rule.hi ? rule.lo : round1(between(d, rule.lo, rule.hi))
}
// Affixes that have an effect on this base form and are not yet present
function affixPool(k, base, taken) {
    const on = k === "w" ? "w" : base.slot === "zub" ? "z" : "g"
    return AFFIXES.filter(one => {
        if (one.on !== on || taken.indexOf(one.id) >= 0) return false
        if (k !== "w") return true
        if (one.only && one.only.indexOf(base.cls) < 0) return false
        if (one.stat === "range" && (isClose(base) || base.range >= 9)) return false
        return !(base.trait === "ton" && (one.stat === "acc" || one.stat === "crit" || one.stat === "critd"))
    })
}
function rollAffixes(d, k, base, count) {
    const out = []
    while (out.length < count) {
        const rule = weighted(d, affixPool(k, base, out.map(one => one[0])), one => one.weight)
        if (!rule) break
        out.push([rule.id, rollAffixValue(d, rule)])
    }
    return out
}
const legendsFor = (k, base) => LEGENDS.filter(one => one.on === (k === "w" ? "w" : base.slot === "zub" ? "z" : "g") && !(k === "w" && !legendWorks(one.id, base)))
// The resonator cannot land critical hits, melee weapons have no magazine
function legendWorks(id, base) {
    if (base.trait === "ton" && (id === "nachhall" || id === "erste" || id === "feder")) return false
    return !(base.mag === 0 && (id === "ernte" || id === "letzte"))
}

// ---- Creation. d needs rng and nextId.

export function makeWeapon(d, wish) {
    const special = wish.uq ? unique(wish.uq) : null, base = weapon(special ? special.base : wish.base)
    const rar = special ? 5 : clamp(Math.floor(wish.rar || 0), 0, 4), lv = clamp(Math.floor(wish.lv || 1), 1, LV_MAX), mods = {}
    for (const slot of weaponClass(base.cls).slots) mods[slot] = null
    return {
        id: nextId(d), k: "w", base: base.id, lv, rar, aff: rollAffixes(d, "w", base, RARITIES[rar].affixes), leg: rar === 4 ? pick(d, legendsFor("w", base)).id : null, uq: special ? special.id : null,
        mods, dur: base.dur, rounds: base.mag, fav: false, up: 0, presets: [null, null, null]
    }
}
export function makeGear(d, wish) {
    const special = wish.uq ? unique(wish.uq) : null, base = gear(special ? special.base : wish.base)
    const rar = special ? 5 : clamp(Math.floor(wish.rar || 0), 0, 4), lv = clamp(Math.floor(wish.lv || 1), 1, LV_MAX)
    return {
        id: nextId(d), k: "g", base: base.id, lv, rar, aff: rollAffixes(d, "g", base, RARITIES[rar].affixes), leg: rar === 4 ? pick(d, legendsFor("g", base)).id : null, uq: special ? special.id : null,
        dur: base.dur, fav: false, up: 0
    }
}
export function makeMod(d, wish) {
    return { id: nextId(d), k: "m", base: mod(wish.base).id, q: clamp(Math.floor(wish.q || 1), 1, 5), fav: false }
}

const has = (filter, id) => !filter || !filter.length || filter.indexOf(id) >= 0
// Newer base forms are more frequent, old ones never disappear entirely
const freshness = (from, lv) => 1 / (1 + Math.max(0, lv - from) / ITEM_ROLL.fresh)
function rollRarity(d, lv, luck, lo, hi) {
    const ranks = RARITIES.filter(one => one.id >= lo && one.id <= hi && (one.id === lo || (lv >= ITEM_ROLL.rarityFrom[one.id] && ITEM_ROLL.rarity[one.id] > 0)))
    const found = weighted(d, ranks, one => ITEM_ROLL.rarity[one.id] * (1 + luck / 100 * ITEM_ROLL.luck * one.id))
    return found ? found.id : lo
}
// Random find. lv: level of the region, the find lies slightly around it (exact: exactly this level and unused).
// luck: find luck in percent · minRar, maxRar: rarity 0–5, for modules quality − 1 · classes: weapon classes · slots: slots of modules and clothing · only: only these modules and clothing (slot, set or id)
// Returns null only if there is nothing matching the filters at this level.
export function rollItem(d, wish) {
    const area = clamp(Math.floor(wish.lv || 1), 1, LV_MAX), lo = clamp(wish.minRar || 0, 0, 5), hi = clamp(wish.maxRar === undefined || wish.maxRar === null ? 4 : wish.maxRar, lo, 5), luck = wish.luck || 0
    const lv = wish.exact ? area : clamp(area + whole(d, ITEM_ROLL.levelLo, ITEM_ROLL.levelHi), 1, LV_MAX), among = one => has(wish.only, one.slot) || has(wish.only, one.id) || has(wish.only, one.set)
    const pools = {
        w: WEAPONS.filter(one => one.from <= area && has(wish.classes, one.cls)),
        m: MODS.filter(one => one.from <= area && among(one) && has(wish.slots, one.slot) && (!wish.classes || !wish.classes.length || one.fits.some(cls => wish.classes.indexOf(cls) >= 0))),
        g: GEAR.filter(one => one.from <= area && among(one) && has(wish.slots, one.slot))
    }
    const kinds = ["w", "m", "g"].filter(k => has(wish.kinds, k) && pools[k].length > 0), k = weighted(d, kinds, one => ITEM_ROLL.kinds[one])
    if (!k) return null
    if (k === "m") return makeMod(d, { base: weighted(d, pools.m, one => freshness(one.from, area)).id, q: rollRarity(d, area, luck, Math.min(4, lo), Math.min(4, hi)) + 1 })
    let rar = rollRarity(d, area, luck, lo, hi)
    if (rar === 5) {
        const known = UNIQUES.filter(one => one.kind === k && !one.gift && one.from <= area && pools[k].some(base => base.id === one.base))
        if (known.length) return k === "w" ? makeWeapon(d, { uq: pick(d, known).id, lv }) : makeGear(d, { uq: pick(d, known).id, lv })
        rar = 4
    }
    const base = weighted(d, pools[k], one => freshness(one.from, area)), made = k === "w" ? makeWeapon(d, { base: base.id, lv, rar }) : makeGear(d, { base: base.id, lv, rar })
    if (wish.exact) return made
    if (made.dur > 0) made.dur = Math.max(1, Math.round(made.dur * between(d, ITEM_ROLL.durLo, 1)))
    if (k === "w" && chance(d, ITEM_ROLL.withMod)) {
        const options = []
        for (const slot of Object.keys(made.mods)) for (const one of MODS) if (one.from <= area && one.slot === slot && !fits(made, slot, { k: "m", base: one.id })) options.push(one)
        if (options.length) {
            const chosen = pick(d, options)
            made.mods[chosen.slot] = makeMod(d, { base: chosen.id, q: rollRarity(d, area, luck, 0, 2) + 1 })
            made.rounds = weaponStats(made).mag
        }
    }
    return made
}

// For the forge. All three return a new item.
export const raiseLevel = (item, lv) => Object.assign({}, item, { lv: clamp(Math.floor(lv), 1, LV_MAX), up: (item.up || 0) + 1 })
export function rerollAffix(d, item, at) {
    const base = item.k === "w" ? weapon(item.base) : gear(item.base), rule = weighted(d, affixPool(item.k, base, item.aff.map(one => one[0])), one => one.weight)
    return rule ? Object.assign({}, item, { aff: item.aff.map((one, i) => i === at ? [rule.id, rollAffixValue(d, rule)] : one) }) : item
}
export function raiseRarity(d, item) {
    if (item.rar >= 4) return item
    const rar = item.rar + 1, base = item.k === "w" ? weapon(item.base) : gear(item.base), aff = item.aff.slice()
    while (aff.length < RARITIES[rar].affixes) {
        const rule = weighted(d, affixPool(item.k, base, aff.map(one => one[0])), one => one.weight)
        if (!rule) break
        aff.push([rule.id, rollAffixValue(d, rule)])
    }
    return Object.assign({}, item, { rar, aff, leg: rar === 4 && !item.leg ? pick(d, legendsFor(item.k, base)).id : item.leg })
}

// ---- Modules

// Factor on advantages: quality, the character's technology (key "modul" in the hero values, percent) and weapon class, if the module sits on a weapon
const strength = (q, tech, cls) => MOD_QUALITY.plus[q - 1] * (1 + (tech || 0) / 100) * (cls ? MOD_CLASS[cls] : 1)
// Advantages grow with quality. If such a value is bad by nature (Hard spring), it shrinks instead.
function modTotals(item, tech, cls) {
    const base = mod(item.base), factor = strength(item.q, tech, cls), out = {}
    for (const key of Object.keys(base.plus)) out[key] = FIXED.indexOf(key) >= 0 ? base.plus[key] : round1(isGood(key, base.plus[key]) ? base.plus[key] * factor : base.plus[key] / factor)
    for (const key of Object.keys(base.minus)) out[key] = (out[key] || 0) + base.minus[key]
    return out
}
function modFx(id, q, tech, cls) {
    const rule = MOD_FX[id], factor = strength(q, tech, cls), out = { id, q }
    for (const key of Object.keys(rule)) {
        if (key === "grow" || key === "shrink") continue
        const value = list(rule.grow).indexOf(key) >= 0 ? rule[key] * factor : list(rule.shrink).indexOf(key) >= 0 ? rule[key] / factor : rule[key]
        out[key] = key === "chance" ? Math.min(WEAPON_CAP.chance, round1(value)) : key === "part" ? round2(value) : round1(value)
    }
    return out
}
// plus: everything that helps, minus: everything that hinders, both with quality applied. cls: weapon class the module sits on (otherwise base effect)
export function modStats(item, bonus, cls) {
    const tech = bonus && bonus.modul || 0, all = modTotals(item, tech, cls), base = mod(item.base), plus = {}, minus = {}
    for (const key of ordered(all)) if (all[key]) (isGood(key, all[key]) ? plus : minus)[key] = all[key]
    return { plus, minus, fx: base.fx ? modFx(base.fx, item.q, tech, cls) : null }
}

const SLOT_ARTICLE = { optik: "eine Zieloptik", lauf: "ein Laufmodul", griff: "einen Griff", magazin: "ein Magazin", schaft: "einen Schaft", gehaeuse: "ein Gehäuse", energie: "eine Energieversorgung", spezial: "ein Spezialmodul" }
const listed = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]
const manyOf = ids => listed(CLASSES.filter(one => ids.indexOf(one.id) >= 0).map(one => one.many))
// "" or the reason why the module does not fit this slot
export function fits(item, slot, part) {
    const form = item && item.k === "w" ? weapon(item.base) : null, base = part && part.k === "m" ? mod(part.base) : null
    if (!form) return "Module gehören an eine Waffe."
    if (!base) return "Das ist kein Modul."
    if (weaponClass(form.cls).slots.indexOf(slot) < 0) return SLOT_ARTICLE[slot] ? "An der Waffe «" + form.name + "» ist kein Platz für " + SLOT_ARTICLE[slot] + "." : "Diesen Platz gibt es an der Waffe nicht."
    if (base.slot !== slot) return "«" + base.name + "» gehört an den Platz " + slotName(base.slot) + "."
    if (base.fits.indexOf(form.cls) < 0) return "«" + base.name + "» passt nur auf " + manyOf(base.fits) + "."
    const all = base.plus.range || base.minus.range || 0, less = base.plus.ap || base.minus.ap || 0
    if (all < 0 && form.range + all < 1) return "Dafür ist die Reichweite dieser Waffe zu kurz."
    if (base.fx === "bajonett" && isClose(form)) return "Diese Waffe wirkt ohnehin nur auf dem Nachbarfeld."
    const gifts = Object.keys(base.plus)
    if (gifts.length && !base.fx && gifts.every(key => key === "covpen") && (isClose(form) || form.trait === "ton")) return isClose(form) ? "Auf dem Nachbarfeld gibt es keine Deckung. Das Modul wäre hier nutzlos." : "Diese Waffe ignoriert Deckung ohnehin."
    if (gifts.length && !base.fx && form.trait === "ton" && gifts.every(key => key === "critd")) return "Diese Waffe trifft nie kritisch."
    if (less < 0 && form.ap < SPRING_AP) return "«" + base.name + "» braucht eine Waffe mit mindestens " + SPRING_AP + " Aktionspunkten je Angriff."
    return ""
}
// Attaches or detaches a module (null). spare: rounds that no longer fit into the magazine and go back into supplies.
export function attach(item, slot, part) {
    const refused = part ? fits(item, slot, part) : item && item.k === "w" && item.mods[slot] !== undefined ? "" : "Diesen Platz gibt es an der Waffe nicht."
    if (refused) return { weapon: item, removed: null, spare: 0, error: refused }
    const mods = Object.assign({}, item.mods), removed = mods[slot]
    mods[slot] = part || null
    const next = Object.assign({}, item, { mods }), room = weaponStats(next).mag, spare = Math.max(0, item.rounds - room)
    if (spare) next.rounds = room
    return { weapon: next, removed, spare, error: "" }
}

// ---- Values of a weapon

// Where the values come from, in the order of the calculation: { kind, name, stats, fx }
function sources(item, bonus) {
    const base = weapon(item.base), out = [], tech = bonus && bonus.modul || 0
    for (const one of item.aff) { const stats = {}; stats[affix(one[0]).stat] = affixValue(one, item.lv); out.push({ kind: "zusatz", name: affix(one[0]).name, stats }) }
    for (const slot of weaponClass(base.cls).slots) {
        const part = item.mods[slot]
        if (part) out.push({ kind: "modul", name: mod(part.base).name, stats: modTotals(part, tech, base.cls), fx: mod(part.base).fx ? modFx(mod(part.base).fx, part.q, tech, base.cls) : null })
    }
    if (base.trait && TRAIT[base.trait].stats) out.push({ kind: "eigenheit", name: TRAITS[base.trait].name, stats: TRAIT[base.trait].stats })
    if (item.uq) out.push({ kind: "einzig", name: unique(item.uq).name, stats: unique(item.uq).stats })
    if (bonus) {
        const stats = {}
        for (const key of WEAPON_KEYS) if (bonus[key]) stats[key] = bonus[key]
        if (bonus["dmg_" + base.cls]) stats.dmg = (stats.dmg || 0) + bonus["dmg_" + base.cls]
        out.push({ kind: "charakter", name: "Charakter", stats })
    }
    return out
}
// A larger magazine rounds in your favour, a smaller one against you. That way every module has an effect, even on a small magazine.
function magazine(base, percent) {
    if (!base.mag) return 0
    const raw = base.mag * (1 + percent / 100)
    return Math.max(1, base.use, percent > 0 ? Math.ceil(raw - 1e-9) : Math.floor(raw + 1e-9))
}
function addFx(into, one) {
    for (let i = 0; i < into.length; i++) if (into[i].id === one.id) {
        const both = Object.assign({}, into[i]), keys = list(MOD_FX[one.id].grow).concat(one.id === "schnellerste" ? ["ap"] : [])
        for (const key of keys) both[key] = key === "chance" ? Math.min(WEAPON_CAP.chance, round1(both[key] + one[key])) : round2(both[key] + one[key])
        into[i] = both
        return
    }
    into.push(one)
}
// Maximum durability of a weapon with modules and affixes. Same as weaponStats(item).durMax, only without all other values: repair lists ask for it for every piece.
function weaponDurMax(item) {
    const base = weapon(item.base)
    let more = 0
    for (const one of item.aff) if (affix(one[0]).stat === "dur") more += affixValue(one, item.lv)
    for (const slot of weaponClass(base.cls).slots) {
        const part = item.mods[slot], form = part ? mod(part.base) : null
        if (form && (form.plus.dur || form.minus.dur)) more += modTotals(part, 0, base.cls).dur
    }
    if (base.trait && TRAIT[base.trait].stats) more += TRAIT[base.trait].stats.dur || 0
    if (item.uq) more += unique(item.uq).stats.dur || 0
    return Math.max(WEAPON_CAP.durLo, Math.round(base.dur + more))
}
// The ordinary attack: ideal distance, half cover in just under every second case
const USUAL = (s, second) => ({ dist: s.best, cover: EXPECT.coverHalf, share: EXPECT.coverShare, second })
// bonus: sum of the hero values (heroStats().all). Weapon values in it apply to every weapon, dmg_<class> only to its class, "modul" strengthens the advantages of the modules.
export function weaponStats(item, bonus) {
    const base = weapon(item.base), total = {}, fx = [], close = isClose(base), sure = base.trait === "ton"
    for (const one of sources(item, bonus)) { addStats(total, one.stats); if (one.fx) addFx(fx, one.fx) }
    if (sure) total.dmg = (total.dmg || 0) + (total.acc || 0) * TRAIT.ton.acc + (total.crit || 0) * TRAIT.ton.crit
    const of = key => total[key] || 0, durMax = Math.max(WEAPON_CAP.durLo, Math.round(base.dur + of("dur"))), dur = clamp(item.dur, 0, durMax), worn = dur <= 0 ? BROKEN.weapon : 1
    const hit = base.dmg * grow(GROW.weapon, item.lv) * RARITY.power[item.rar] * (1 + Math.max(WEAPON_CAP.dmgLo, of("dmg")) / 100) * worn
    const range = close ? base.range : clamp(base.range + of("range"), 1, 9), status = key => round1(clamp(of(key), 0, WEAPON_CAP.chance)), min = round1(hit * (1 - base.spread)), max = round1(hit * (1 + base.spread))
    // Range beyond the field is not wasted but helps with aiming
    const over = close ? 0 : Math.max(0, base.range + of("range") - 9) * RANGE_OVER
    const out = {
        name: itemName(item), cls: base.cls, min, max, avg: round2((min + max) / 2), shots: base.shots, use: base.use, ap: Math.max(1, base.ap + of("ap")),
        acc: sure ? 100 : round1(clamp((base.acc + of("acc") + over) * worn, EXPECT.hitLo, WEAPON_CAP.acc)), crit: sure ? 0 : round1(clamp(base.crit + of("crit"), 0, WEAPON_CAP.crit)), critd: sure ? 0 : round1(clamp(base.critd + of("critd"), 0, WEAPON_CAP.critd)),
        range, best: close ? base.best : clamp(base.best + of("range"), 1, range), near: round1(clamp(of("near"), -WEAPON_CAP.near, WEAPON_CAP.near)), covpen: round1(clamp(of("covpen"), 0, WEAPON_CAP.covpen)),
        pierce: round1(clamp(of("pierce"), WEAPON_CAP.pierceLo, WEAPON_CAP.pierce)), mag: magazine(base, of("mag")), reload: base.mag ? Math.max(0, base.reload + of("reload")) : 0,
        kg: round1(Math.max(WEAPON_CAP.kgLo, base.kg + of("kg"))), dur: round1(dur), durMax, wear: round2(Math.max(WEAPON_CAP.wearLo, 1 + of("wear") / 100)), sparen: round1(clamp(of("sparen"), 0, WEAPON_CAP.sparen)), lebens: round1(clamp(of("lebens"), 0, WEAPON_CAP.lebens)),
        chances: { brand: status("brand"), blut: status("blut"), gift: status("giftc"), schock: status("schockc"), frost: status("frostc") },
        versus: { tier: round1(of("dmg_tier")), mensch: round1(of("dmg_mensch")), masch: round1(of("dmg_masch")) },
        dtype: base.dtype, ammo: base.ammo, trait: base.trait, fx, leg: item.leg || null, uq: item.uq || null, uqfx: item.uq ? unique(item.uq).fx : null,
        close, sure, broken: worn < 1, form: { best: base.best, range: base.range }, perAp: 0
    }
    out.perAp = round2(damagePerAp(out, USUAL(out, 0)))
    return out
}
// Values on the character contributed by a carried weapon with its modules (dodge, find luck). heroStats() counts them like clothing.
export function weaponHeroStats(item) {
    const base = weapon(item.base), out = {}
    const take = stats => { if (stats) for (const key of Object.keys(stats)) if (isHeroStat(key)) out[key] = round1((out[key] || 0) + stats[key]) }
    for (const one of item.aff) { const id = affix(one[0]).stat; if (isHeroStat(id)) { const stats = {}; stats[id] = affixValue(one, item.lv); take(stats) } }
    for (const slot of weaponClass(base.cls).slots) if (item.mods[slot] && HERO_MODS[item.mods[slot].base]) take(modTotals(item.mods[slot], 0, base.cls))
    if (base.trait) take(TRAIT[base.trait].stats)
    if (item.uq) take(unique(item.uq).stats)
    return out
}

// ---- Comparison figures

const fxOf = (s, id) => { for (const one of s.fx) if (one.id === id) return one; return null }
// Expected damage per action point against a single target. Reloading is spread over the attacks.
// at: { dist, cover, share, armor, reload, still, first, foe, second } · dist: tiles · cover, share: deduction from cover and how often · armor: armor relative to the half value
// reload: weight of reloading · still: share without movement · first: first attack of the fight · foe: "tier" | "mensch" | "masch" · second: how often a second target stands next to it
export function damagePerAp(s, at) {
    const far = Math.max(0, at.dist - s.range), dist = Math.min(at.dist, s.range), still = at.still === undefined ? EXPECT.still : at.still, armor = at.armor === undefined ? EXPECT.armor : at.armor
    const calm = fxOf(s, "aufgelegt"), track = fxOf(s, "nachfuehren"), mark = fxOf(s, "markiert"), echo = fxOf(s, "echo"), blade = fxOf(s, "bajonett"), quick = fxOf(s, "schnellerste"), sun = fxOf(s, "sonnig"), split = fxOf(s, "gabel"), bomb = fxOf(s, "werfer"), second = at.second || 0
    const turns = Math.max(1, EXPECT.turnAp / s.ap), marked = mark && !at.first ? 0.6 * (1 - Math.pow(1 - mark.chance / 100 * (1 - Math.pow(0.35, s.shots)), turns)) : 0
    const extra = (dist <= 2 ? s.near : 0) + (calm ? calm.acc * still : 0) + (s.trait === "geduld" ? TRAIT.geduld.acc * still : 0) + (track && !at.first ? track.acc * Math.min(track.max, (turns - 1) / 2) : 0) + marked * EXPECT.mark.acc
    const cover = s.close ? 0 : (at.share === undefined ? 1 : at.share) * Math.max(0, (at.cover || 0) - s.covpen)
    const hit = s.sure ? 1 : clamp(s.acc + extra - Math.max(0, dist - s.best) * EXPECT.perField - cover - EXPECT.evade, EXPECT.hitLo, EXPECT.hitHi) / 100
    const crit = s.sure ? 0 : Math.min(WEAPON_CAP.crit, s.crit + marked * EXPECT.mark.crit) / 100 * s.critd / 100
    // Status effects, echo and secondary targets trigger once per attack as soon as a shot hits, and are measured against the whole attack
    const full = s.shots * s.avg, any = 1 - Math.pow(1 - hit, s.shots)
    let strike = full * hit * (1 + crit) * (1 + armor) / (1 + armor * (1 - s.pierce / 100))
    if (s.trait === "geduld") strike *= 1 + TRAIT.geduld.dmg / 100 * still
    if (at.foe) strike *= Math.max(0, 1 + s.versus[at.foe] / 100)
    if (blade && dist <= 1) strike *= 1 + blade.part
    if (echo) strike += any * echo.chance / 100 * echo.part * full
    for (const key of ["brand", "blut", "gift"]) if (s.chances[key] && !(at.foe === "masch" && key !== "brand")) strike += any * s.chances[key] / 100 * EXPECT.dot[key] * full
    let wide = 0
    if (s.trait === "faecher") wide += TRAIT.faecher.part
    if (s.trait === "kette") wide += TRAIT.kette.part
    if (split) wide += split.chance / 100 * split.part
    strike += any * wide * second * full
    const spent = s.mag ? Math.max(0, s.use * (1 - s.sparen / 100) - (sun ? sun.cells / turns : 0)) / s.mag * s.reload * (at.reload === undefined ? 1 : at.reload) : 0
    const ap = Math.max(1, s.ap + far * 0.5 - (quick ? at.first ? quick.ap : quick.ap * s.ap / EXPECT.fightAp : 0))
    const each = strike / (ap + spent)
    return bomb && !at.first ? Math.max(each, (each * (EXPECT.fightAp - bomb.ap) + bomb.part * full * EXPECT.hitHi / 100 * (1 + second)) / EXPECT.fightAp) : each
}
// Benefit beyond pure damage as a factor
function usefulness(s) {
    const fx = id => fxOf(s, id), W = WORTH
    let reach = 1 + W.best * (Math.min(W.bestMax, s.best) - W.bestAt) + W.range * (Math.min(W.rangeMax, s.range) - W.rangeAt), more = 0
    if (s.best > 2) reach += W.near * s.near
    if (s.trait === "sprung") more += 0.05
    more += (W.trait[s.trait] || 0) + W.dtype[s.dtype]
    more += s.chances.frost * W.frost + s.chances.schock * W.schock + s.lebens * W.lebens + (s.versus.tier + s.versus.mensch + s.versus.masch) * W.versus
    if (fx("leise")) more += W.fx.leise
    if (fx("blenden")) more += fx("blenden").chance * W.fx.blenden
    if (fx("stoeren")) more += fx("stoeren").chance * W.fx.stoeren
    if (fx("dornen")) more += fx("dornen").part * W.fx.dornen
    if (fx("rueckschlag")) more += fx("rueckschlag").part * W.fx.rueckschlag
    if (s.leg) more += W.leg
    if (s.uq) more += W.uq
    const cost = s.ammo ? ammoOf(s.ammo).value * s.use * (1 - s.sparen / 100) / s.ap : 0
    return Math.max(0.2, reach) * Math.max(0.2, 1 + more) * (1 - W.ammo * cost) * W.cadence[Math.min(W.cadence.length - 1, s.ap)] * Math.max(0.5, 1 - W.kg * s.kg - W.wear * (s.wear - 1) + W.dur * (s.durMax - W.durAt))
}
const curve = (rule, value) => (value < 0 ? -1 : 1) * rule.times * Math.log(1 + Math.abs(value) / rule.half)
const statWorth = (key, value) => STAT_CURVE[key] ? curve(STAT_CURVE[key], value) : (STAT_WEIGHT[key] || 0) * value
// Number for sorting and for ▲▼. Compare only within the same kind (weapons with weapons, modules with modules, clothing with clothing).
export const powerOf = (item, bonus) => powerWith(item, bonus, item.k === "w" ? weaponStats(item, bonus) : item.k === "g" ? gearStats(item) : null)
// s: already computed values of the item (not needed for modules)
function powerWith(item, bonus, s) {
    if (item.k === "w") return round2(damagePerAp(s, USUAL(s, WORTH.second)) * 10 * usefulness(s))
    let total = 0
    if (item.k === "m") {
        const all = modTotals(item, bonus && bonus.modul), fx = mod(item.base).fx
        for (const key of Object.keys(all)) total += statWorth(key, all[key])
        if (fx) total += FX_WEIGHT[fx] * (FX_WEIGHT[fx] > 0 ? strength(item.q, bonus && bonus.modul) : 1 / strength(item.q, bonus && bonus.modul))
        return round2(20 + total)
    }
    total = curve(STAT_CURVE.armor, s.armor) - 1.4 * s.kg
    for (const key of Object.keys(s.stats)) total += statWorth(key, s.stats[key])
    return round2(20 + total + (item.leg ? 12 : 0) + (item.uq ? 18 : 0))
}
// Trade value in tokens, whole number from 1. For a weapon the attached modules count.
export function valueOf(item) {
    if (item.k === "m") return Math.max(1, Math.round(PRICE.mod * (1 + PRICE.from * (mod(item.base).from - 1)) * MOD_QUALITY.value[item.q - 1]))
    const isWeapon = item.k === "w", base = isWeapon ? weapon(item.base) : gear(item.base), full = durMaxOf(item), state = full > 0 ? clamp(item.dur / full, 0, 1) : 1
    const kind = isWeapon ? PRICE.weapon * (PRICE.cls[base.cls] || 1) : PRICE.gear * PRICE.slot[base.slot]
    let total = Math.max(1, Math.round(kind * (1 + PRICE.from * (base.from - 1)) * (1 + PRICE.perLevel * (item.lv - 1)) * RARITY.value[item.rar] * (1 - PRICE.worn * (1 - state))))
    if (isWeapon) for (const slot of Object.keys(item.mods)) if (item.mods[slot]) total += valueOf(item.mods[slot])
    return total
}

// ---- Clothing, backpacks, accessories

// Durability depends on the base form, only two unique items never wear out
const gearDurMax = item => item.uq && ["naht", "laden"].indexOf(unique(item.uq).fx) >= 0 ? 0 : gear(item.base).dur
// Fixed values grow slightly with level and rarity, so that accessories also gain something from upgrading. Drawbacks stay the same.
export function gearStats(item) {
    const base = gear(item.base), special = item.uq ? unique(item.uq) : null, durMax = gearDurMax(item), dur = durMax ? clamp(item.dur, 0, durMax) : 0, broken = durMax > 0 && dur <= 0
    const stats = {}, factor = (1 + GEAR_STAT_GROW * (item.lv - 1)) * RARITY.power[item.rar]
    for (const key of Object.keys(base.stats)) stats[key] = FIXED.indexOf(key) >= 0 || !isGood(key, base.stats[key]) ? base.stats[key] : base.stats[key] * factor
    for (const one of item.aff) stats[affix(one[0]).stat] = (stats[affix(one[0]).stat] || 0) + affixValue(one, item.lv)
    if (special) addStats(stats, special.stats)
    const clean = {}
    for (const key of ordered(stats)) if (stats[key] && round1(stats[key]) !== 0) clean[key] = round1(stats[key])
    return { armor: round1(base.armor * grow(GROW.armor, item.lv) * RARITY.power[item.rar] * (broken ? BROKEN.armor : 1)), kg: base.kg, dur: round1(dur), durMax, broken, stats: clean, set: base.set, slot: base.slot, leg: item.leg || null, uq: item.uq || null, uqfx: special ? special.fx : null }
}
// Durability after wear. amount: points at ordinary wear. Parts without durability stay as they are.
export function wornDown(item, amount, bonus) {
    if (item.k === "m") return 0
    const s = item.k === "w" ? weaponStats(item, bonus) : gearStats(item)
    return s.durMax > 0 ? round2(Math.max(0, Math.min(item.dur, s.durMax) - amount * (item.k === "w" ? s.wear : 1))) : item.dur
}
export function durMaxOf(item) { return item.k === "m" ? 0 : item.k === "w" ? weaponDurMax(item) : gearDurMax(item) }

// ---- Names

export function itemName(item) {
    if (item.k === "m") return mod(item.base).name
    if (item.uq) return unique(item.uq).name
    const base = item.k === "w" ? weapon(item.base) : gear(item.base)
    return item.leg ? base.name + " «" + legend(item.leg).name + "»" : item.aff.length ? base.name + " " + affix(item.aff[0][0]).name : base.name
}
// Name without affix and legend, for narrow places. The rarity's sign and colour are shown next to it there.
export const shortName = item => item.uq ? unique(item.uq).name : (item.k === "w" ? weapon(item.base) : item.k === "m" ? mod(item.base) : gear(item.base)).name
// { id: 0–5, name, colour, sign }. Modules carry the name of their quality.
export function rarityOf(item) {
    if (item.k !== "m") return RARITIES[item.rar]
    const like = RARITIES[MOD_QUALITY.rarity[item.q - 1]]
    return { id: like.id, name: QUALITIES[item.q - 1], colour: like.colour, sign: like.sign }
}

// ---- Texts with numbers

// Percentages on the whole character are named differently from the fixed values of the single piece
const LONG_NAME = { armorp: "Rüstung insgesamt", hpp: "Lebenspunkte insgesamt" }
// Like statText, but with the correct singular: "−1 action point per attack"
function say(id, value) {
    const text = statText(id, value) + (LONG_NAME[id] ? " insgesamt" : "")
    return Math.abs(round1(value)) === 1 ? text.replace("Aktionspunkte", "Aktionspunkt").replace("Freie Schritte", "freier Schritt") : text.replace("Freie Schritte", "freie Schritte")
}
const percent = value => comma(value) + " %"
const steps = (n, one, many) => n + " " + (n === 1 ? one : many)
const share = part => Math.round(part * 100) + " %"
const TRAIT_NUMBERS = {
    stoss: t => steps(t.push, "Feld", "Felder"), geduld: t => "+" + t.acc + " % Präzision, +" + t.dmg + " % Schaden", faecher: t => share(t.part) + " Schaden je Nachbarfeld", schwer: t => "+" + t.ap + " AP", durch: t => t.stats.pierce + " % Durchschlag", kette: t => share(t.part) + " Schaden",
    brand: t => t.stats.brand + " % je Treffer", frost: t => t.stats.frostc + " % je Treffer", ruest: t => "−" + t.armor + " % je Treffer, höchstens " + t.max + "-mal", blut: t => t.stats.blut + " % je Treffer", betaeub: t => t.chance + " %, −" + t.ap + " AP",
    schock: t => t.stats.schockc + " % Schock, +" + t.stats.dmg_masch + " % gegen Maschinen", lache: t => steps(t.turns, "Runde", "Runden"), sog: t => steps(t.pull, "Feld", "Felder"), sprung: t => "Umkreis " + t.radius + " Felder", zeit: t => "+" + t.ap + " AP"
}
const FX_NUMBERS = {
    markiert: f => percent(f.chance), nachfuehren: f => "+" + percent(f.acc) + " je Angriff, höchstens " + f.max + "-mal", schnellerste: f => "−" + f.ap + " AP", gabel: f => percent(f.chance), dornen: f => share(f.part) + " des Waffenschadens", aufgelegt: f => "+" + percent(f.acc),
    sonnig: f => steps(f.cells, "Zelle", "Zellen") + " je Runde", rueckschlag: f => share(f.part) + " des Waffenschadens", blenden: f => percent(f.chance) + " bis " + f.near + " Felder", bajonett: f => "+" + share(f.part), stoeren: f => percent(f.chance) + ", −" + f.ap + " AP", werfer: f => share(f.part) + " eines ganzen Angriffs, " + f.ap + " AP", echo: f => percent(f.chance)
}
const LEGEND_NUMBERS = {
    nachhall: l => share(l.part) + " Schaden", letzte: l => "+" + l.dmg + " %", henker: l => "+" + l.dmg + " % unter " + share(l.below) + " Leben", wut: l => "bis +" + l.dmg + " %", kettenglied: l => "+" + l.dmg + " % je Gegner, höchstens " + l.max + "-mal", standfest: l => "+" + l.armorp + " %",
    echo: l => share(l.part), wanderer: l => share(l.hp) + " der Lebenspunkte", goldzahn: l => "+" + l.money + " %", ruhepuls: l => "+" + l.ausw + " % je Punkt, höchstens " + l.max + " Punkte"
}
const UNIQUE_NUMBERS = {
    heimweh: u => "+" + u.dmg + " % je Etappe, höchstens " + u.max + " %", choral: u => "+" + u.dmg + " % je Treffer, höchstens " + u.max + "-mal", appell: u => "+" + u.dmg + " % je Gegner, höchstens " + u.max + "-mal", naht: u => share(u.hp) + " der Lebenspunkte", kolonne: u => "+" + u.dmg + " %", nadelherz: u => share(u.part) + " Schaden"
}
const withNumbers = (text, table, id, numbers) => table[id] && numbers ? text + " (" + table[id](numbers) + ")" : text
export const traitText = id => ({ id, name: TRAITS[id].name, text: withNumbers(TRAITS[id].text, TRAIT_NUMBERS, id, TRAIT[id]) })
export const fxText = fx => ({ id: fx.id, name: FX_TEXT[fx.id].name, text: withNumbers(FX_TEXT[fx.id].text, FX_NUMBERS, fx.id, fx) })
export const legendText = id => ({ id, name: legend(id).name, text: withNumbers(legend(id).text, LEGEND_NUMBERS, id, LEGEND[id]) })
export const uniqueText = id => ({ id: unique(id).fx, name: unique(id).name, text: withNumbers(unique(id).fxText, UNIQUE_NUMBERS, unique(id).fx, UNIQUE[unique(id).fx]) })

// ---- Comparison

const damageText = s => (s.shots > 1 ? s.shots + " × " : "") + Math.round(s.min) + "–" + Math.round(s.max)
const whole0 = value => String(Math.round(value)).replace("-", "−")
const pct = value => whole0(value) + " %"
const signed = (value, digits, unit) => (value > 0 ? "+" : value < 0 ? "−" : "") + (digits ? comma(Math.abs(value)) : String(Math.abs(Math.round(value)))) + unit
const ap = value => comma(value) + " AP", fields = value => steps(value, "Feld", "Felder")
// Order and labels of all comparisons. get: number, show: display, digits: decimal places, good: direction (0 = neither), core: show even on a tie
const ROWS = [
    { id: "perAp", name: "Schaden je Aktionspunkt", get: s => s.perAp, show: s => comma(s.perAp), digits: 1, unit: "", good: 1, core: true },
    { id: "dmg", name: "Schaden je Angriff", get: s => s.avg * s.shots, show: damageText, digits: 1, unit: "", good: 1, core: true },
    { id: "ap", name: "Kosten je Angriff", get: s => s.ap, show: s => ap(s.ap), digits: 1, unit: " AP", good: -1, core: true },
    { id: "acc", name: "Präzision", get: s => s.acc, show: s => pct(s.acc), unit: " %", good: 1, core: true },
    { id: "crit", name: "Kritische Treffer", get: s => s.crit, show: s => pct(s.crit), unit: " %", good: 1 },
    { id: "critd", name: "Kritischer Schaden", get: s => s.critd, show: s => "+" + pct(s.critd), unit: " %", good: 1 },
    { id: "range", name: "Reichweite", get: s => s.range, show: s => fields(s.range), unit: "", good: 1 },
    { id: "best", name: "Ideale Entfernung", get: s => s.best, show: s => "bis " + s.best, unit: "", good: 1 },
    { id: "near", name: "Präzision auf 1–2 Felder", get: s => s.near, show: s => signed(s.near, 0, " %"), unit: " %", good: 1 },
    { id: "covpen", name: "Durch Deckung", get: s => s.covpen, show: s => pct(s.covpen), unit: " %", good: 1 },
    { id: "pierce", name: "Durchschlag", get: s => s.pierce, show: s => pct(s.pierce), unit: " %", good: 1 },
    { id: "mag", name: "Magazin", get: s => s.mag, show: s => s.mag ? String(s.mag) : "keines", unit: "", good: 1 },
    { id: "reload", name: "Nachladen", get: s => s.reload, show: s => s.mag ? ap(s.reload) : "nie", digits: 1, unit: " AP", good: -1 },
    { id: "use", name: "Munition je Angriff", get: s => s.use, show: s => s.ammo ? s.use + " Schuss" : "keine", unit: "", good: -1 },
    { id: "sparen", name: "Munition sparen", get: s => s.sparen, show: s => pct(s.sparen), unit: " %", good: 1 },
    { id: "brand", name: "Brandchance", get: s => s.chances.brand, show: s => pct(s.chances.brand), unit: " %", good: 1 },
    { id: "blut", name: "Blutungschance", get: s => s.chances.blut, show: s => pct(s.chances.blut), unit: " %", good: 1 },
    { id: "gift", name: "Giftchance", get: s => s.chances.gift, show: s => pct(s.chances.gift), unit: " %", good: 1 },
    { id: "schock", name: "Schockchance", get: s => s.chances.schock, show: s => pct(s.chances.schock), unit: " %", good: 1 },
    { id: "frost", name: "Frostchance", get: s => s.chances.frost, show: s => pct(s.chances.frost), unit: " %", good: 1 },
    { id: "tier", name: "Schaden gegen Mutanten", get: s => s.versus.tier, show: s => signed(s.versus.tier, 0, " %"), unit: " %", good: 1 },
    { id: "mensch", name: "Schaden gegen Menschen", get: s => s.versus.mensch, show: s => signed(s.versus.mensch, 0, " %"), unit: " %", good: 1 },
    { id: "masch", name: "Schaden gegen Maschinen", get: s => s.versus.masch, show: s => signed(s.versus.masch, 0, " %"), unit: " %", good: 1 },
    { id: "lebens", name: "Lebensraub", get: s => s.lebens, show: s => percent(s.lebens), digits: 1, unit: " %", good: 1 },
    { id: "dur", name: "Haltbarkeit jetzt", get: s => s.durMax ? s.dur / s.durMax * 100 : 0, show: s => pct(s.dur / s.durMax * 100), unit: " %", good: 1 },
    { id: "durMax", name: "Haltbarkeit", get: s => s.durMax, show: s => whole0(s.durMax), unit: "", good: 1 },
    { id: "wear", name: "Verschleiss", get: s => s.wear * 100, show: s => pct(s.wear * 100), unit: " %", good: -1 },
    { id: "kg", name: "Gewicht", get: s => s.kg, show: s => comma(s.kg) + " kg", digits: 1, unit: " kg", good: -1 }
]
function compared(rule, neu, alt) {
    const cut = value => rule.digits ? round1(value) : Math.round(value), now = cut(rule.get(neu)), before = alt ? cut(rule.get(alt)) : null, delta = alt ? round1(now - before) : 0
    if (alt ? !delta && !rule.core : (!now || (now === 100 && (rule.id === "dur" || rule.id === "wear"))) && !rule.core) return null
    return { id: rule.id, name: rule.name, now: rule.show(neu), before: alt ? rule.show(alt) : "–", text: alt ? delta ? signed(delta, rule.digits, rule.unit) : "gleich" : "", better: !alt || !delta ? 0 : delta * rule.good > 0 ? 1 : delta * rule.good < 0 ? -1 : 0 }
}
const other = (id, name, now, before) => now === before ? [] : [{ id, name, now, before, text: "anders", better: 0 }]
// Abilities that are added or lost. bad: drawbacks
function abilityRows(neu, alt, first) {
    const out = [], find = (all, id) => { for (const one of all) if (one.id === id) return one; return null }
    for (const one of neu) {
        const old = find(alt, one.id)
        if (first || (old && old.text === one.text)) continue
        const grew = old && old.weight !== undefined ? one.weight - old.weight : 1
        out.push({ id: "f_" + one.id, name: one.name, now: "ja", before: old ? "ja" : "nein", text: old ? grew > 0 ? "stärker" : "schwächer" : "neu", better: (one.bad ? -1 : 1) * (grew > 0 ? 1 : -1) })
    }
    for (const one of alt) if (!find(neu, one.id)) out.push({ id: "f_" + one.id, name: one.name, now: "nein", before: "ja", text: "fällt weg", better: one.bad ? 1 : -1 })
    return out
}
// Measure of a module ability for "stronger" and "weaker"
const fxWeight = fx => fx.chance !== undefined ? fx.chance : fx.part !== undefined ? fx.part : fx.acc !== undefined ? fx.acc : fx.ap || fx.cells || 1
function abilitiesOf(s) {
    const out = []
    if (s.trait) { const t = traitText(s.trait); out.push({ id: s.trait, name: t.name, text: t.text, bad: s.trait === "schwer" }) }
    for (const one of list(s.fx)) { const t = fxText(one); out.push({ id: one.id, name: t.name, text: t.text, weight: fxWeight(one), bad: one.id === "rueckschlag" }) }
    if (s.leg) { const t = legendText(s.leg); out.push({ id: "leg_" + s.leg, name: t.name, text: t.text }) }
    if (s.uq) { const t = uniqueText(s.uq); out.push({ id: "uq_" + s.uqfx, name: t.name, text: t.text }) }
    return out
}
const row0 = (id, name, now, before, text, better) => ({ id, name, now, before, text, better })
const nameOfDamage = id => { for (const one of DAMAGE) if (one.id === id) return one.name; return "" }
// Comparison in fixed order: { id, name, now, before, text, better }. now, before and text are finished texts, better 1 better, −1 worse, 0 neither.
// old null: empty slot. Weapon values then have no rating (better 0, text empty), abilities and character values count as a gain. Different kinds (weapon and module) cannot be compared, the result is then empty.
export function compareItems(neu, alt, bonus) {
    if (!neu || (alt && alt.k !== neu.k)) return []
    if (neu.k === "w") {
        const a = weaponStats(neu, bonus), b = alt ? weaponStats(alt, bonus) : null, out = []
        for (const rule of ROWS) { const row = compared(rule, a, b); if (row) out.push(row) }
        if (b) return out.concat(other("dtype", "Schadensart", nameOfDamage(a.dtype), nameOfDamage(b.dtype)), a.ammo && b.ammo ? other("ammo", "Munition", ammoOf(a.ammo).name, ammoOf(b.ammo).name) : [], statRows(weaponHeroStats(neu), weaponHeroStats(alt)), abilityRows(abilitiesOf(a), abilitiesOf(b)))
        return out.concat(statRows(weaponHeroStats(neu), {}), abilityRows(abilitiesOf(a), []))
    }
    if (neu.k === "m") {
        const a = modStats(neu, bonus), b = alt ? modStats(alt, bonus) : null, join = s => Object.assign({}, s.plus, s.minus)
        return statRows(join(a), b ? join(b) : {}).concat(abilityRows(abilitiesOf({ fx: a.fx ? [a.fx] : [] }), b && b.fx ? abilitiesOf({ fx: [b.fx] }) : []))
    }
    const a = gearStats(neu), b = alt ? gearStats(alt) : { armor: 0, stats: {}, durMax: 0, kg: 0, set: null, leg: null, uq: null }, join = s => Object.assign({}, s.stats, { armor: round1((s.stats.armor || 0) + s.armor) })
    const out = statRows(join(a), join(b))
    const state = s => s.durMax ? Math.round(s.dur / s.durMax * 100) : 100
    if (alt && a.durMax && b.durMax && state(a) !== state(b)) out.push(row0("dur", "Haltbarkeit jetzt", pct(state(a)), pct(state(b)), signed(state(a) - state(b), 0, " %"), state(a) > state(b) ? 1 : -1))
    if (alt && a.durMax !== b.durMax) out.push(a.durMax && b.durMax ? row0("durMax", "Haltbarkeit", String(a.durMax), String(b.durMax), signed(a.durMax - b.durMax, 0, ""), a.durMax > b.durMax ? 1 : -1) : row0("durMax", "Haltbarkeit", a.durMax ? String(a.durMax) : "unbegrenzt", b.durMax ? String(b.durMax) : "unbegrenzt", "anders", a.durMax ? -1 : 1))
    if (a.kg !== b.kg) out.push(row0("kg", "Gewicht", comma(a.kg) + " kg", alt ? comma(b.kg) + " kg" : "–", signed(a.kg - b.kg, 1, " kg"), a.kg < b.kg ? 1 : -1))
    return out.concat(other("set", "Set", a.set ? setOf(a.set).name : "keines", b.set ? setOf(b.set).name : "keines"), abilityRows(abilitiesOf(a), abilitiesOf(b)))
}
// Compare values from STATS, order as there
const rowText = (one, value) => !value ? "–" : one.id === "armor" ? comma(value) : signed(value, 1, one.unit === "%" ? " %" : one.unit)
function statRows(a, b) {
    const out = []
    for (const one of STATS) {
        const now = a[one.id] || 0, before = b[one.id] || 0, delta = round1(now - before), unit = one.unit === "%" ? " %" : one.unit
        if (delta) out.push(row0(one.id, LONG_NAME[one.id] || one.name, rowText(one, now), rowText(one, before), signed(delta, 1, unit), delta * one.good > 0 ? 1 : -1))
    }
    return out
}
// Damage per action point in the situations from SITUATIONS. old may be missing. Shows what a module is good for.
export function situationRows(neu, alt, bonus) {
    const a = weaponStats(neu, bonus), b = alt ? weaponStats(alt, bonus) : null
    return SITUATIONS.map(one => {
        const now = round2(inSituation(a, one)), before = b ? round2(inSituation(b, one)) : null, delta = b ? round1(now) - round1(before) : 0
        return row0(one.id, one.name, comma(now), b ? comma(before) : "–", b ? delta ? signed(delta, 1, "") : "gleich" : "", delta > 0 ? 1 : delta < 0 ? -1 : 0)
    })
}
export function inSituation(s, one) {
    return damagePerAp(s, { dist: one.dist === "nah" ? 1 : Math.min(8, s.form.best + (s.close ? 0 : one.dist)), cover: one.cover, armor: one.armor, reload: one.reload, still: one.still, first: one.first, second: one.second })
}

// ---- Views

// Calculation of the average damage per hit: { text, change, value }
export function damageSteps(item, bonus) {
    const base = weapon(item.base), out = [{ text: "Grundwert " + base.name, change: "", value: comma(base.dmg) }], level = grow(GROW.weapon, item.lv), rare = RARITY.power[item.rar], times = value => "× " + String(round2(value)).replace(".", ",")
    let hit = base.dmg, add = 0
    if (item.lv > 1) { hit *= level; out.push({ text: "Stufe " + item.lv, change: times(level), value: comma(hit) }) }
    if (item.rar > 0) { hit *= rare; out.push({ text: RARITIES[item.rar].name, change: times(rare), value: comma(hit) }) }
    for (const one of sources(item, bonus)) if (one.stats.dmg) { add += one.stats.dmg; out.push({ text: one.kind === "zusatz" ? "Zusatz " + one.name : one.name, change: signed(one.stats.dmg, 1, " %"), value: comma(hit * (1 + Math.max(WEAPON_CAP.dmgLo, add) / 100)) }) }
    if (base.trait === "ton") {
        const all = {}
        for (const one of sources(item, bonus)) addStats(all, one.stats)
        const tone = (all.acc || 0) * TRAIT.ton.acc + (all.crit || 0) * TRAIT.ton.crit
        if (round1(tone)) { add += tone; out.push({ text: TRAITS.ton.name + ": aus Präzision und kritischer Chance", change: signed(tone, 1, " %"), value: comma(hit * (1 + Math.max(WEAPON_CAP.dmgLo, add) / 100)) }) }
    }
    hit *= 1 + Math.max(WEAPON_CAP.dmgLo, add) / 100
    if (item.dur <= 0) { hit *= BROKEN.weapon; out.push({ text: "Beschädigt", change: times(BROKEN.weapon), value: comma(hit) }) }
    return out
}
const line = (id, text, good) => ({ id, text, good })
const statLines = stats => STATS.filter(one => stats[one.id]).map(one => line(one.id, say(one.id, stats[one.id]), isGood(one.id, stats[one.id])))
function weaponLines(item, s) {
    const out = [
        line("dmg", "Schaden " + damageText(s) + (s.dtype === "wucht" ? "" : ", " + nameOfDamage(s.dtype)), null), line("ap", ap(s.ap) + " je Angriff", null), line("perAp", "Schaden je Aktionspunkt " + comma(s.perAp), null),
        line("acc", s.sure ? "Verfehlt nie" : "Präzision " + pct(s.acc), null), line("crit", s.sure ? "Nie kritisch" : "Kritisch " + pct(s.crit) + ", +" + pct(s.critd) + " Schaden", null),
        line("range", s.close ? "Nahkampf, " + fields(s.range) : "Reichweite " + fields(s.range) + ", ideal bis " + s.best, null)
    ]
    if (s.mag) out.push(line("mag", "Magazin " + s.mag + ", Nachladen " + ap(s.reload), null), line("ammo", ammoOf(s.ammo).name + ", " + s.use + " je Angriff", null))
    if (s.broken) out.push(line("broken", "Beschädigt: Schaden und Präzision × " + comma(BROKEN.weapon), false))
    for (const rule of ROWS) if (["near", "covpen", "pierce", "sparen", "brand", "blut", "gift", "schock", "frost", "tier", "mensch", "masch", "lebens"].indexOf(rule.id) >= 0 && Math.round(rule.get(s)) !== 0) out.push(line(rule.id, rule.name + " " + rule.show(s), rule.get(s) > 0))
    if (s.wear !== 1) out.push(line("wear", "Verschleiss " + signed((s.wear - 1) * 100, 0, " %"), s.wear < 1))
    return out.concat(statLines(weaponHeroStats(item)))
}
function setText(id) {
    const set = setOf(id)
    const steps = set.steps.map(one => ({
        count: one.n,
        stats: Object.keys(one.stats).map(key => say(key, one.stats[key])),
        effect: one.fx ? SET_TEXT[one.fx] : null
    }))
    return {
        id: "set_" + id,
        name: "Set «" + set.name + "»",
        text: steps.map(one => one.count + " Teile: " + one.stats.join(", ")
            + (one.effect ? ", «" + one.effect.name + "»: " + one.effect.text : "")).join(" · "),
        steps
    }
}
// Installed modules for the picture: { slot: id }, null without modules
export function fittedOf(item) {
    const out = {}
    for (const slot of Object.keys(item && item.mods || {})) if (item.mods[slot]) out[slot] = item.mods[slot].base
    return Object.keys(out).length ? out : null
}
const HAND = { prim: "Primärwaffe", sek: "Sekundärwaffe", nah: "Nahkampfwaffe" }
function fitText(item) {
    if (item.k === "w") return "Trägt sich als " + weaponClass(weapon(item.base).cls).hand.map(one => HAND[one]).join(" oder ")
    if (item.k === "g") { for (const one of GEAR_SLOTS) if (one.id === gear(item.base).slot) return "Gehört an den Platz " + one.name; return "" }
    const ids = mod(item.base).fits, ranged = CLASSES.filter(one => one.id !== "nah").every(one => ids.indexOf(one.id) >= 0)
    return "Passt auf " + (ranged ? ids.indexOf("nah") >= 0 ? "alle Waffen" : "alle Waffen ausser Nahkampf" : manyOf(ids).replace(/(Automatische|Improvisierte|Experimentelle) /g, word => word.toLowerCase()))
}
// Everything the detail view shows. lines: good true = advantage, false = drawback, null = neutral base value.
// Additionally affixes: [{ at, id, name, text, best, most }] (best: text of the highest possible value, most: only its number), slots: [{ slot, name, mod: { id, base, title, q, rarity, text } | null }] and steps (damage calculation) for weapons.
export function itemView(item, bonus) {
    const isWeapon = item.k === "w", isMod = item.k === "m", base = isWeapon ? weapon(item.base) : isMod ? mod(item.base) : gear(item.base), special = item.uq ? unique(item.uq) : null
    const s = isWeapon ? weaponStats(item, bonus) : isMod ? modStats(item, bonus) : gearStats(item)
    const kind = isWeapon ? weaponClass(base.cls).name : isMod ? slotName(base.slot) : GEAR_SLOTS.filter(one => one.id === base.slot)[0].name
    let lines = [], traits = abilitiesOf(isMod ? { fx: s.fx ? [s.fx] : [] } : s).map(one => ({ id: one.id, name: one.name, text: one.text, good: !one.bad }))
    if (isWeapon) lines = weaponLines(item, s)
    else if (isMod) lines = statLines(s.plus).concat(statLines(s.minus))
    else {
        const plates = round1(s.armor + (s.stats.armor || 0)), rest = Object.assign({}, s.stats, { armor: 0 })
        if (plates > 0) lines.push(line("armor0", "Rüstung " + comma(plates), null))
        if (s.broken) lines.push(line("broken", "Beschädigt: Rüstung × " + comma(BROKEN.armor), false))
        lines = lines.concat(statLines(rest))
        if (base.set) traits = traits.concat([setText(base.set)])
    }
    const out = {
        id: item.id, k: item.k, base: item.base, title: itemName(item), form: base.name, kind, rarity: rarityOf(item), lv: isMod ? 0 : item.lv, lines, traits, story: special ? special.story : base.text,
        kg: isMod ? Math.max(0, base.minus.kg || 0) : s.kg, dur: isMod ? 0 : s.dur, durMax: isMod ? 0 : s.durMax, value: valueOf(item), power: powerWith(item, bonus, s), fav: !!item.fav, fits: fitText(item), affixes: [], slots: [], steps: [],
        art: (isWeapon ? "waffen/k/" : "dinge/") + item.base + ".png", fitted: isWeapon ? fittedOf(item) : null
    }
    if (!isMod) out.affixes = item.aff.map((one, at) => { const rule = affix(one[0]), top = Math.abs(rule.hi) > Math.abs(rule.lo) ? rule.hi : rule.lo; return { at, id: one[0], name: rule.name, text: say(rule.stat, affixValue(one, item.lv)), best: say(rule.stat, affixValue([one[0], top], item.lv)), most: valueText(rule.stat, affixValue([one[0], top], item.lv)) } })
    if (isWeapon) {
        out.slots = weaponClass(base.cls).slots.map(slot => { const part = item.mods[slot]; return { slot, name: slotName(slot), mod: part ? { id: part.id, base: part.base, title: itemName(part), q: part.q, rarity: rarityOf(part), text: modText(part, bonus, base.cls) } : null } })
        out.steps = damageSteps(item, bonus)
    }
    return out
}
// Effect of a module in one line: "+7 % accuracy, +0.2 kg weight"
export function modText(item, bonus, cls) {
    const s = modStats(item, bonus, cls)
    return statLines(s.plus).concat(statLines(s.minus)).map(one => one.text).concat(s.fx ? [FX_TEXT[s.fx.id].name] : []).join(", ")
}

// ---- Check of a saved item: "" or what is wrong. Never throws.

// Saved template of a weapon: { name, mods: { slot: id or null }, bases: { slot: type } }
const isPreset = one => !!one && typeof one === "object" && typeof one.name === "string" && !!one.mods && typeof one.mods === "object" && (!one.bases || Object.keys(one.bases).every(slot => !!mod(one.bases[slot])))
export function checkItem(item) {
    if (!item || typeof item !== "object" || !isWhole(item.id, 1, 1e9)) return "Kennung fehlt"
    if (item.k === "m") return mod(item.base) && isWhole(item.q, 1, 5) ? "" : "Unbekanntes Modul"
    const base = item.k === "w" ? weapon(item.base) : item.k === "g" ? gear(item.base) : null, special = item.uq ? unique(item.uq) : null
    if (!base) return "Unbekannter Gegenstand"
    if (!isWhole(item.lv, 1, LV_MAX) || !isWhole(item.rar, 0, 5) || !Array.isArray(item.aff) || typeof item.dur !== "number" || !(item.dur >= 0 && item.dur < 1e4)) return "Werte ausserhalb der Grenzen"
    if (!item.aff.every(one => Array.isArray(one) && affix(one[0]) && typeof one[1] === "number" && Math.abs(one[1]) < 1000)) return "Unbekannter Zusatz"
    if ((item.leg && !legend(item.leg)) || (item.uq && !(special && special.base === item.base))) return "Unbekannte Eigenheit"
    if (item.k === "g") return ""
    if (!item.mods || typeof item.mods !== "object" || !isWhole(item.rounds, 0, 1000) || !Array.isArray(item.presets) || item.presets.length !== 3) return "Waffe unvollständig"
    if (!item.presets.every(one => one === null || isPreset(one))) return "Vorlage unlesbar"
    for (const slot of weaponClass(base.cls).slots) { const part = item.mods[slot]; if (part === undefined || (part && (checkItem(part) || fits(item, slot, part)))) return "Modul passt nicht" }
    return ""
}
