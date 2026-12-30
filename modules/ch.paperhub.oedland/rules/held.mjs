// The player character: adding up values, experience, attributes, talents, mastery, views.
//
// heroStats(state, wish) → { all, hpMax, apMax, armor, ausw, carry, weight, load, res, sets, weapon, rules, fx, rad, burden, from }
//   all      sum per key from werte.mjs, plus "modul" (percent stronger modules through technology). Exactly this is "bonus" for weaponStats and itemView.
//            all.armor also includes the armor of the clothing. Values in res and ausw are capped, in all they are not.
//   rules    { [rule]: numbers of the rank } from talents, meaning: RULES in data/talente.mjs
//   fx       ids of worn clothing: set effects (SET_FX), legendary quirks (LEGEND), unique ones (UNIQUE). Those of the weapons are in weapon[slot].leg and .uqfx
//   burden   "leicht" | "schwer" | "zuviel"   rad  radiation level or null
//   from     only with wish.sources: all contributions [{ kind, id, name, stats }]
//   wish     { sources: true } · { without: slot } without this slot (for fair comparisons) · { weapons: false } without weapon values, faster
//
// Experience: gainXp(d, amount, out, lv) adds experience bonus and difficulty itself. The caller passes the raw amount.
//   lv: level of the source, enemies that are too easy teach less (omit for contracts and events).
import { clamp, comma, isWhole, round1, thousands } from "./kern.mjs"
import { ATTRIBUTES, STATS, addStats, isGood, stat, statText } from "./werte.mjs"
import { ATTR, ATTR_FX, ATTR_STEPS, DIFFICULTY, HERO, LEVEL_CAP } from "./balance/grund.mjs"
import { MOD_TECH, WEAPON_CAP } from "./balance/gegenstand.mjs"
import { HURT } from "./balance/kampf.mjs"
import { RELEARN_AT } from "./balance/basis.mjs"
import {
    BELT_SLOTS, EVADE_CAP, LEVEL_HEAL, LOAD, MASTERY, NAME_MAX, RAD_STEPS, RESPEC, TALENT_RULES, TALENT_START, TREE_NEED, XP_LOW, XP_PACE, XP_PER_FIGHT
} from "./balance/held.mjs"
import { EQUIP, GEAR_SLOTS, SET_FX, gear, setOf, use } from "./data/ausruestung.mjs"
import { DAMAGE, weapon, weaponClass } from "./data/waffen.mjs"
import { mod } from "./data/module.mjs"
import { unique } from "./data/besonderes.mjs"
import { baseBonus, stageOf } from "./data/basis.mjs"
import { ability } from "./data/faehigkeiten.mjs"
import { MASTERIES, RULES, TALENTS, TREES, mastery, talent, treeOf } from "./data/talente.mjs"
import { ORIGINS, origin } from "./data/herkunft.mjs"
import { checkItem, gearStats, itemName, makeGear, makeMod, makeWeapon, weaponHeroStats, weaponStats } from "./gegenstand.mjs"

// ---- Contributions

const KINDS = { grund: "Grundwert", attribut: "Attribut", herkunft: "Herkunft", talent: "Talent", meisterschaft: "Meisterschaft", ausruestung: "Ausrüstung", set: "Set", forschung: "Forschung", zustand: "Zustand" }
const HANDS = ["prim", "sek", "nah"]
const RESIST = ["wucht", "energie", "feuer", "gift", "strahl"]

// Effect of an attribute at this value, including thresholds
export function attributeStats(id, value) {
    const over = value - ATTR.start, out = {}, step = ATTR_STEPS[id]
    if (over) for (const key of Object.keys(ATTR_FX[id])) out[key] = round1(ATTR_FX[id][key] * over)
    if (step) { const n = step.at.filter(at => value >= at).length; if (n) out[step.stat] = (out[step.stat] || 0) + n }
    if (id === "te" && over > 0) out.modul = MOD_TECH * over
    return out
}
// Mastery: diminishing, with no upper limit on points
export function masteryStats(id, points) {
    const out = {}, stats = MASTERY.stats[id]
    for (const key of Object.keys(stats)) out[key] = round1(stats[key] * points * MASTERY.half / (points + MASTERY.half))
    return out
}
function talentStats(one, rank) {
    const out = {}
    for (const key of Object.keys(one.stats)) out[key] = round1(one.stats[key] * rank)
    return out
}
export function radStep(rad) {
    let found = null
    for (const one of RAD_STEPS) if (rad >= one.at) found = one
    return found
}
const RAD_TEXT = {
    flau: { name: "Flau", text: "Metallgeschmack. Du redest dir ein, es sei der Löffel." },
    krank: { name: "Strahlenkrank", text: "Die Hände zittern, und die Treppe hat mehr Stufen als gestern." },
    gezeichnet: { name: "Gezeichnet", text: "Du wirfst nachts einen Schatten, der nicht ganz stimmt." }
}

// Number of worn parts per set
function wornSets(equip, without) {
    const count = {}
    for (const slot of EQUIP) {
        const item = slot === without ? null : equip[slot]
        if (item && item.k === "g") { const id = gear(item.base).set; if (id) count[id] = (count[id] || 0) + 1 }
    }
    return Object.keys(count).map(id => ({ id, n: count[id], steps: setOf(id).steps.filter(one => count[id] >= one.n).map(one => one.n) }))
}
// Reports every contribution to add(kind, id, name, stats). named: false omits the names, they cost time and are only needed for "Where does this come from?"
function contributions(state, without, named, add) {
    const hero = state.hero
    for (const one of ATTRIBUTES) if (hero.attrs[one.id] !== ATTR.start) add("attribut", one.id, named ? one.name + " " + hero.attrs[one.id] : "", attributeStats(one.id, hero.attrs[one.id]))
    const from = origin(hero.origin)
    if (from) add("herkunft", from.id, from.trait.name, from.trait.stats)
    for (const id of Object.keys(hero.talents)) add("talent", id, talent(id).name, talentStats(talent(id), hero.talents[id]))
    for (const id of Object.keys(hero.mastery)) if (hero.mastery[id] > 0) add("meisterschaft", id, named ? mastery(id).name + " " + hero.mastery[id] : "", masteryStats(id, hero.mastery[id]))
    for (const slot of EQUIP) {
        const item = slot === without ? null : hero.equip[slot]
        if (!item) continue
        const name = named ? itemName(item) : ""
        if (item.k === "w") { add("ausruestung", slot, name, weaponHeroStats(item)); continue }
        const s = gearStats(item), stats = Object.assign({}, s.stats)
        if (s.armor) stats.armor = (stats.armor || 0) + s.armor
        add("ausruestung", slot, name, stats)
    }
    for (const one of wornSets(hero.equip, without)) for (const step of setOf(one.id).steps) if (one.n >= step.n) add("set", one.id, named ? "Set «" + setOf(one.id).name + "», " + step.n + " Teile" : "", step.stats)
    if (state.base) add("forschung", "forschung", "Erledigte Forschung", baseBonus(state.base))
    const sick = radStep(hero.rad)
    if (sick) add("zustand", sick.id, RAD_TEXT[sick.id].name, sick.stats)
}
// ---- Weight

// Weight of an item in kg. Loose modules weigh what they weigh on the weapon.
export function kgOf(item) {
    if (item.k === "w") {
        // Same as weaponStats(item).kg, only without all other values: only the modules change the weight
        let kg = weapon(item.base).kg
        for (const slot of Object.keys(item.mods)) if (item.mods[slot]) { const one = mod(item.mods[slot].base); if (one.plus.kg) return weaponStats(item).kg; kg += one.minus.kg || 0 }
        return round1(Math.max(WEAPON_CAP.kgLo, kg))
    }
    return item.k === "g" ? gear(item.base).kg : Math.max(0, mod(item.base).minus.kg || 0)
}

// ---- All together

const ALWAYS = ["hpp", "armor", "armorp", "ausw", "trag", "apmax", "hp"]
const baseLife = level => HERO.hp + HERO.hpLevel * (level - 1)
export function heroStats(state, wish) {
    const hero = state.hero, without = wish && wish.without || null, from = wish && wish.sources ? [] : null, all = {}
    for (const key of ALWAYS) all[key] = 0
    contributions(state, without, !!from, (kind, id, name, stats) => { addStats(all, stats); if (from && Object.keys(stats).length) from.push({ kind, id, name, stats }) })
    const carry = Math.max(1, round1(HERO.carry + all.trag))
    let weight = 0
    for (const slot of EQUIP) if (slot !== without && hero.equip[slot]) weight += kgOf(hero.equip[slot])
    if (state.trip) for (const item of state.trip.items) weight += kgOf(item)
    weight = round1(weight)
    const load = Math.round(weight / carry * 1000) / 1000, burden = load > 1 ? "zuviel" : load > LOAD.heavy ? "schwer" : "leicht"
    if (burden !== "leicht") {
        const stats = burden === "schwer" ? LOAD.heavyStats : LOAD.overStats
        if (from) from.push({ kind: "zustand", id: "last", name: burden === "schwer" ? "Schwer beladen" : "Überladen", stats })
        addStats(all, stats)
    }
    for (const key of Object.keys(all)) all[key] = round1(all[key])
    const res = {}, sets = wornSets(hero.equip, without), rules = {}, fx = []
    for (const id of RESIST) res[id] = clamp(all["res_" + id] || 0, -HURT.resMax, HURT.resMax)
    for (const id of Object.keys(hero.talents)) { const rule = talent(id).rule; if (rule) rules[rule] = TALENT_RULES[rule][hero.talents[id] - 1] }
    for (const one of sets) for (const step of setOf(one.id).steps) if (step.fx && one.n >= step.n) fx.push(step.fx)
    for (const slot of EQUIP) {
        const item = slot === without ? null : hero.equip[slot]
        if (item && item.k === "g") { if (item.leg) fx.push(item.leg); if (item.uq) fx.push(unique(item.uq).fx) }
    }
    const weapons = { prim: null, sek: null, nah: null }, sick = radStep(hero.rad)
    if (!wish || wish.weapons !== false) for (const slot of HANDS) if (slot !== without && hero.equip[slot]) weapons[slot] = weaponStats(hero.equip[slot], all)
    return {
        all, hpMax: Math.max(1, Math.round((baseLife(hero.level) + all.hp) * Math.max(0.1, 1 + all.hpp / 100))), apMax: Math.max(3, HERO.ap + all.apmax),
        armor: Math.max(0, Math.round(all.armor * (1 + all.armorp / 100))), ausw: clamp(round1(HERO.evade + all.ausw), 0, EVADE_CAP), carry, weight, load, res, sets, weapon: weapons, rules, fx,
        rad: sick ? sick.id : null, burden, from
    }
}
export const hpMaxOf = state => heroStats(state, { weapons: false }).hpMax
// After every change to equipment, talents or attributes: hit points in the same proportion. Changing clothes never heals and never costs anything:
// the fraction lost in rounding down stays in hero.part, otherwise you would lose a point with every back and forth.
export function fitLife(d, before) {
    const now = hpMaxOf(d), hero = d.hero
    if (now === before) return
    const exact = hero.hp >= before ? now : hero.hp <= 0 ? 0 : Math.max(1, Math.round((hero.hp + (hero.part || 0)) * now / before * 1e6) / 1e6)
    hero.hp = Math.min(now, Math.floor(exact))
    hero.part = hero.hp < now ? Math.round((exact - hero.hp) * 1e6) / 1e6 : 0
}

// ---- Experience

export const difficultyOf = state => DIFFICULTY.filter(one => one.id === state.difficulty)[0] || DIFFICULTY[1]
const nice = value => Math.max(1, Math.round(value / XP_PACE.round)) * XP_PACE.round
// Experience from level level to the next
export function needXp(level) {
    const at = clamp(level, 1, LEVEL_CAP), trips = XP_PACE.first + XP_PACE.perLevel * at
    return nice(trips * XP_PACE.fights * XP_PER_FIGHT(at) / (1 - Math.min(0.6, trips * XP_PACE.quests)))
}
// Experience until the next mastery point, if n have already been received
export const masteryXp = n => nice((MASTERY.trips + MASTERY.more * n) * XP_PACE.fights * XP_PER_FIGHT(LEVEL_CAP))
export function masteryEarned(hero) {
    let n = hero.masteryPoints
    for (const id of Object.keys(hero.mastery)) n += hero.mastery[id]
    return n
}
export const xpToNext = hero => hero.level < LEVEL_CAP ? needXp(hero.level) : masteryXp(masteryEarned(hero))
// Share of experience that a source of level lv still teaches
export const xpShare = (level, lv) => clamp(1 - XP_LOW.perLevel * Math.max(0, level - lv - XP_LOW.free), XP_LOW.min, 1)

export function gainXp(d, amount, out, lv) {
    if (!(amount > 0)) return 0
    const hero = d.hero, before = heroStats(d, { weapons: false })
    const gain = Math.max(1, Math.round(amount * (lv === undefined || lv === null ? 1 : xpShare(hero.level, lv)) * (1 + (before.all.xp || 0) / 100) * difficultyOf(d).xp))
    hero.xp += gain
    if (out) out.push({ kind: "erfahrung", n: gain, text: "+" + thousands(gain) + " Erfahrung" })
    let rose = false
    while (hero.xp >= xpToNext(hero)) {
        hero.xp -= xpToNext(hero)
        if (hero.level >= LEVEL_CAP) {
            hero.masteryPoints++
            if (out) out.push({ kind: "meisterschaft", points: hero.masteryPoints, text: "Ein Punkt Meisterschaft. Du lernst noch immer." })
            continue
        }
        hero.level++
        hero.talentPoints++
        const attr = hero.level % ATTR.everyLevels === 0
        if (attr) hero.attrPoints++
        rose = true
        if (out) out.push({ kind: "stufe", level: hero.level, attr, text: "Stufe " + hero.level + ". " + (attr ? "Ein Talentpunkt und ein Attributpunkt warten." : "Ein Talentpunkt wartet.") })
    }
    if (rose) { const now = hpMaxOf(d); hero.hp = Math.min(now, hero.hp + (now - before.hpMax) + Math.round(now * LEVEL_HEAL)) }
    return gain
}

// ---- New life

const trimmed = (text, instead) => { const clean = typeof text === "string" ? text.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim() : ""; return clean || instead }
export const cleanName = trimmed
const ATTR_SUM = ATTR.start * ATTRIBUTES.length + ATTR.points
// "" or the reason why the distribution is not possible (without the origin's bonus)
export function checkAttrs(attrs) {
    if (!attrs || typeof attrs !== "object") return "Die Attribute fehlen."
    let sum = 0
    for (const one of ATTRIBUTES) {
        if (!isWhole(attrs[one.id], ATTR.lo, ATTR.hiStart)) return one.name + " liegt nicht zwischen " + ATTR.lo + " und " + ATTR.hiStart + "."
        sum += attrs[one.id]
    }
    return sum > ATTR_SUM ? "Das " + (sum - ATTR_SUM === 1 ? "ist 1 Punkt" : "sind " + (sum - ATTR_SUM) + " Punkte") + " zu viel." : sum < ATTR_SUM ? (ATTR_SUM - sum === 1 ? "Es bleibt noch 1 Punkt" : "Es bleiben noch " + (ATTR_SUM - sum) + " Punkte") + " zu verteilen." : ""
}
function bornAttrs(from, attrs) {
    const base = checkAttrs(attrs) ? from.attrs : attrs, out = {}
    for (const one of ATTRIBUTES) out[one.id] = base[one.id] + (from.bonus[one.id] || 0)
    return out
}
// How much of this consumable is on the belt at the start, the rest is in supplies
const belted = (from, id) => Math.min(use(id).stack, from.uses[id] || 0)
// Wish: { name, face: "h_1".."h_10", origin, attrs }. If something is missing or does not fit, the origin's suggestion applies. Returns the section state.hero.
// Supplies and modules for it: startGoods(origin) → state.goods and startItems(d, origin) → state.stash.items
export function newHero(d, wish) {
    const from = origin(wish.origin) || ORIGINS[0], equip = {}
    for (const slot of EQUIP) {
        const base = from.equip[slot]
        equip[slot] = !base ? null : HANDS.indexOf(slot) >= 0 ? makeWeapon(d, { base, lv: 1, rar: 0 }) : makeGear(d, { base, lv: 1, rar: 0 })
    }
    const talents = {}, belt = []
    talents[from.gift] = 1
    for (let i = 0; i < BELT_SLOTS; i++) belt.push(from.belt[i] ? { id: from.belt[i], n: belted(from, from.belt[i]) } : null)
    const hero = {
        name: trimmed(wish.name, "Neun"), face: /^h_([1-9]|10)$/.test(wish.face || "") ? wish.face : "h_1", origin: from.id, level: 1, xp: 0, attrs: bornAttrs(from, wish.attrs), attrPoints: 0, talentPoints: TALENT_START, talents, mastery: {}, masteryPoints: 0,
        hp: 1, part: 0, rad: 0, equip, active: from.active, belt
    }
    hero.hp = hpMaxOf({ hero, trip: null, base: null })
    return hero
}
export function startGoods(id) {
    const from = origin(id) || ORIGINS[0], uses = Object.assign({}, from.uses)
    for (const one of from.belt) { uses[one] -= belted(from, one); if (!uses[one]) delete uses[one] }
    return { money: from.money, mats: Object.assign({}, from.mats), ammo: Object.assign({}, from.ammo), uses }
}
export const startItems = (d, id) => (origin(id) || ORIGINS[0]).stash.map(base => makeMod(d, { base, q: 1 }))

// Page "New life": origins and distribution, ready for display. wish: { origin, attrs }
export function createView(wish) {
    const from = origin(wish.origin) || ORIGINS[0], base = wish.attrs || from.attrs, reason = checkAttrs(base), left = ATTR_SUM - ATTRIBUTES.reduce((n, one) => n + (base[one.id] || 0), 0)
    const attrs = {}
    for (const one of ATTRIBUTES) attrs[one.id] = (base[one.id] || ATTR.lo) + (from.bonus[one.id] || 0)
    const hero = newHero({ rng: 1, nextId: 1 }, { origin: from.id })
    hero.attrs = attrs
    const s = heroStats({ hero, trip: null, base: null })
    return {
        origins: ORIGINS.map(one => ({
            id: one.id, name: one.name, text: one.text, chosen: one.id === from.id, trait: { name: one.trait.name, text: one.trait.text, lines: statLines(one.trait.stats) },
            ability: abilityInfo(talent(one.gift).grants), talent: talent(one.gift).name, bonus: Object.keys(one.bonus).map(id => "+" + one.bonus[id] + " " + nameOfAttr(id)).join(", "),
            weapons: HANDS.filter(slot => one.equip[slot]).map(slot => weapon(one.equip[slot]).name).join(" und ")
        })),
        attrs: ATTRIBUTES.map(one => ({
            id: one.id, name: one.name, text: one.text, value: base[one.id], bonus: from.bonus[one.id] || 0, total: attrs[one.id], lines: statLines(attributeStats(one.id, attrs[one.id])),
            less: base[one.id] > ATTR.lo, more: left > 0 && base[one.id] < ATTR.hiStart, next: nextAttribute(one.id, attrs[one.id])
        })),
        left, ok: !reason, reason, suggest: Object.assign({}, from.attrs), values: mainValues(s)
    }
}

// ---- Talents

export const rankOf = (hero, id) => hero.talents[id] || 0
export function treePoints(hero, tree) {
    let n = 0
    for (const id of Object.keys(hero.talents)) if (talent(id).tree === tree) n += hero.talents[id]
    return n
}
export function abilitiesOf(state) {
    const out = []
    for (const one of TALENTS) if (one.grants && rankOf(state.hero, one.id) > 0) out.push(one.grants)
    return out
}
// "" or why this talent is not possible right now
export function talentBlocked(hero, id) {
    const one = talent(id)
    if (!one) return "Dieses Talent gibt es nicht."
    if (rankOf(hero, id) >= one.ranks) return "«" + one.name + "» ist voll ausgebildet."
    const missing = TREE_NEED[one.row] - treePoints(hero, one.tree)
    if (missing > 0) return "Dafür brauchst du " + TREE_NEED[one.row] + " Punkte im Baum " + treeOf(one.tree).name + ", " + (missing === 1 ? "einer fehlt" : "es fehlen " + missing) + "."
    for (const need of one.needs) if (!rankOf(hero, need)) return "Zuerst brauchst du «" + talent(need).name + "»."
    return hero.talentPoints > 0 ? "" : "Du hast keinen Talentpunkt übrig."
}
// Text of a rule with its numbers
export function ruleText(id, rank) {
    const text = Array.isArray(RULES[id].text) ? RULES[id].text[rank - 1] : RULES[id].text, numbers = TALENT_RULES[id][rank - 1]
    return text.replace(/\{(\w+)(%?)\}/g, (all, key, part) => comma(part ? numbers[key] * 100 : numbers[key]))
}
function statLines(stats) {
    return STATS.filter(one => stats[one.id]).map(one => ({ id: one.id, text: statText(one.id, stats[one.id]), good: isGood(one.id, stats[one.id]) })).concat(stats.modul ? [{ id: "modul", text: "+" + comma(stats.modul) + " % stärkere Vorteile von Modulen", good: true }] : [])
}
function abilityInfo(id) { const one = id ? ability(id) : null; return one ? { id, name: one.name, text: one.text, sign: one.sign } : null }
function talentLines(one, rank) {
    if (!rank) return []
    const out = one.grants ? [{ id: "grants", text: "Fähigkeit «" + ability(one.grants).name + "»", good: true }] : []
    return out.concat(statLines(talentStats(one, rank)), one.rule ? [{ id: "rule", text: ruleText(one.rule, rank), good: true }] : [])
}
const giftOf = hero => { const from = origin(hero.origin); return from ? from.gift : "" }
const isGift = (hero, id) => giftOf(hero) === id
// A tree, ready for display. talents: state "zu" locked | "offen" learnable | "wartet" only the point is missing | "voll"
export function treeView(state, id) {
    const hero = state.hero, tree = treeOf(id) || TREES[0], points = treePoints(hero, tree.id), list = TALENTS.filter(one => one.tree === tree.id)
    const free = Object.assign({}, hero, { talentPoints: 1 })
    return {
        id: tree.id, name: tree.name, text: tree.text, points, free: hero.talentPoints, trees: TREES.map(one => ({ id: one.id, name: one.name, points: treePoints(hero, one.id), chosen: one.id === tree.id })),
        rows: TREE_NEED.map((need, row) => ({ row, need, open: points >= need, text: need ? "ab " + need + " Punkten" : "" })),
        talents: list.map(one => {
            const rank = rankOf(hero, one.id), full = rank >= one.ranks, reason = talentBlocked(hero, one.id), reachable = !talentBlocked(free, one.id)
            return {
                id: one.id, name: one.name, row: one.row, col: one.col, rank, max: one.ranks, key: one.key, text: one.text, needs: one.needs, can: !reason, reason, state: full ? "voll" : !reason ? "offen" : reachable ? "wartet" : "zu",
                now: talentLines(one, rank), next: full ? [] : talentLines(one, rank + 1), ability: abilityInfo(one.grants), gift: isGift(hero, one.id)
            }
        }),
        links: list.reduce((out, one) => out.concat(one.needs.map(need => ({ from: need, to: one.id, on: rankOf(hero, need) > 0 }))), [])
    }
}
const respecCost = hero => RESPEC.base + RESPEC.perLevel * hero.level
function spentTalents(hero) {
    let n = 0
    for (const id of Object.keys(hero.talents)) n += hero.talents[id]
    return n - (hero.talents[giftOf(hero)] ? 1 : 0)
}
function respecBlocked(state) {
    const hero = state.hero
    if (state.trip) return "Umlernen braucht ein Bett und Ruhe. Beides steht in der Basis."
    if (stageOf(state.base, "kranken") < RELEARN_AT) return "Umlernen geht ab Stufe " + RELEARN_AT + " der Krankenstation."
    if (!spentTalents(hero) && masteryEarned(hero) === hero.masteryPoints) return "Es gibt noch nichts, was du verlernen könntest."
    return state.goods.money < respecCost(hero) ? "Umlernen kostet " + thousands(respecCost(hero)) + " Marken, dir fehlen " + thousands(respecCost(hero) - state.goods.money) + "." : ""
}
export const respecView = state => ({ cost: respecCost(state.hero), points: spentTalents(state.hero), mastery: masteryEarned(state.hero) - state.hero.masteryPoints, can: !respecBlocked(state), reason: respecBlocked(state), text: "Du erhältst alle Talentpunkte und die Meisterschaft zurück. Attribute und dein erstes Talent bleiben." })

// ---- Attributes

function nameOfAttr(id) { return ATTRIBUTES.filter(one => one.id === id)[0].name }
function attributeBlocked(hero, id) {
    if (!ATTR_FX[id]) return "Dieses Attribut gibt es nicht."
    if (hero.attrs[id] >= ATTR.hi) return nameOfAttr(id) + " ist auf dem Höchstwert " + ATTR.hi + "."
    return hero.attrPoints > 0 ? "" : "Attributpunkte gibt es alle " + ATTR.everyLevels + " Stufen."
}
// What the next point brings, and when the next threshold comes
function nextAttribute(id, value) {
    if (value >= ATTR.hi) return { gain: [], step: "" }
    const now = attributeStats(id, value), then = attributeStats(id, value + 1), gain = {}, rule = ATTR_STEPS[id], at = rule ? rule.at.filter(one => one > value)[0] : 0
    for (const key of Object.keys(then)) if (round1(then[key] - (now[key] || 0))) gain[key] = round1(then[key] - (now[key] || 0))
    for (const key of Object.keys(now)) if (then[key] === undefined) gain[key] = round1(-now[key])
    return { gain: statLines(gain), step: at ? "Ab " + at + ": " + statText(rule.stat, 1) : "" }
}

// ---- Actions

const busy = d => d.battle ? "Mitten im Kampf ist dafür keine Zeit." : ""
const bump = (map, id) => { map[id] = (map[id] || 0) + 1 }
export const ACTIONS = {
    "held.attribut": { parts: ["hero"], run(d, action, out) {
        const refused = busy(d) || attributeBlocked(d.hero, action.id)
        if (refused) return refused
        const before = hpMaxOf(d)
        d.hero.attrs[action.id]++
        d.hero.attrPoints--
        fitLife(d, before)
        out.push({ kind: "attribut", id: action.id, value: d.hero.attrs[action.id], text: nameOfAttr(action.id) + " steigt auf " + d.hero.attrs[action.id] + "." })
    } },
    "held.talent": { parts: ["hero"], run(d, action, out) {
        const refused = busy(d) || talentBlocked(d.hero, action.id)
        if (refused) return refused
        const before = hpMaxOf(d), one = talent(action.id)
        bump(d.hero.talents, one.id)
        d.hero.talentPoints--
        fitLife(d, before)
        const rank = d.hero.talents[one.id]
        out.push({ kind: "talent", id: one.id, tree: one.tree, rank, grants: rank === 1 ? one.grants : null, text: rank === 1 && one.grants ? "Neue Fähigkeit: «" + ability(one.grants).name + "»." : "«" + one.name + "» " + (one.ranks > 1 ? "auf Rang " + rank + " von " + one.ranks + "." : "gelernt.") })
    } },
    "held.meisterschaft": { parts: ["hero"], run(d, action, out) {
        const refused = busy(d) || (!mastery(action.id) ? "Diese Richtung gibt es nicht." : d.hero.masteryPoints > 0 ? "" : d.hero.level < LEVEL_CAP ? "Meisterschaft beginnt nach Stufe " + LEVEL_CAP + "." : "Du hast keinen Punkt Meisterschaft übrig.")
        if (refused) return refused
        const before = hpMaxOf(d)
        bump(d.hero.mastery, action.id)
        d.hero.masteryPoints--
        fitLife(d, before)
        out.push({ kind: "meister", id: action.id, n: d.hero.mastery[action.id], text: "«" + mastery(action.id).name + "» auf " + d.hero.mastery[action.id] + "." })
    } },
    "held.umlernen": { parts: ["hero", "goods"], run(d, action, out) {
        const refused = busy(d) || respecBlocked(d)
        if (refused) return refused
        const hero = d.hero, before = hpMaxOf(d), cost = respecCost(hero), gift = giftOf(hero), kept = hero.talents[gift] ? 1 : 0
        hero.talentPoints += spentTalents(hero)
        hero.masteryPoints = masteryEarned(hero)
        hero.talents = {}
        hero.mastery = {}
        if (kept) hero.talents[gift] = 1
        d.goods.money -= cost
        fitLife(d, before)
        out.push({ kind: "umlernen", money: cost, text: "Drei Tage Fieber, dann Stille. " + hero.talentPoints + " Talentpunkte sind wieder frei." })
    } }
}

// ---- Views

const signed = value => (value > 0 ? "+" : value < 0 ? "−" : "±") + comma(Math.abs(value))
const kg = value => comma(value) + " kg"
const NAMED = { hp: "Lebenspunkte", ap: "Aktionspunkte je Runde", armor: "Rüstung", ausw: "Ausweichen", trag: "Tragfähigkeit" }
function mainValues(s) {
    return [
        { id: "hp", name: NAMED.hp, text: thousands(s.hpMax) }, { id: "ap", name: NAMED.ap, text: comma(s.apMax) }, { id: "armor", name: NAMED.armor, text: thousands(s.armor) },
        { id: "ausw", name: NAMED.ausw, text: comma(s.ausw) + " %" }, { id: "trag", name: NAMED.trag, text: kg(s.carry) }
    ]
}
// Which keys belong to a displayed value and what it starts from
const PARTS_OF = { hp: ["hp", "hpp"], ap: ["apmax"], armor: ["armor", "armorp"], ausw: ["ausw"], trag: ["trag"] }
// "Where does this come from?" id: hp, ap, armor, ausw, trag or a key from werte.mjs. rows in the order of the calculation
export function explain(state, id) {
    const s = heroStats(state, { sources: true }), keys = PARTS_OF[id] || [id], one = stat(id), rows = [], hero = state.hero
    const main = mainValues(s).filter(value => value.id === id)[0]
    if (id === "hp") rows.push({ kind: "grund", kindName: KINDS.grund, name: "Stufe " + hero.level, text: comma(baseLife(hero.level)), good: true })
    else if (PARTS_OF[id]) rows.push({ kind: "grund", kindName: KINDS.grund, name: "Von Anfang an", text: id === "armor" ? "0" : id === "trag" ? kg(HERO.carry) : id === "ap" ? comma(HERO.ap) : comma(HERO.evade) + " %", good: true })
    for (const key of keys) for (const from of s.from) if (from.stats[key]) rows.push({ kind: from.kind, kindName: KINDS[from.kind], name: from.name, text: key === "modul" ? signed(from.stats[key]) + " %" : signed(from.stats[key]) + (stat(key).unit === "%" ? " %" : stat(key).unit), good: key === "modul" || isGood(key, from.stats[key]) })
    const sum = s.all[id] || 0, limited = id.indexOf("res_") === 0 && s.res[id.slice(4)] !== sum
    return {
        id, name: main ? main.name : id === "modul" ? "Vorteile von Modulen" : one ? one.name : "", total: main ? main.text : signed(limited ? s.res[id.slice(4)] : sum) + (id === "modul" ? " %" : one ? one.unit === "%" ? " %" : one.unit : ""), rows,
        note: id === "hp" || id === "armor" ? "Zuerst zählen die festen Werte, dann alle Prozente zusammen." : limited ? "Mehr als " + HURT.resMax + " % wirken nicht." : id === "ausw" && s.ausw === EVADE_CAP ? "Mehr als " + EVADE_CAP + " % wirken nicht." : one && one.where === "w" ? "Gilt für jede deiner Waffen, dazu kommen ihre eigenen Werte." : ""
    }
}
function setViews(s) {
    return s.sets.map(one => {
        const set = setOf(one.id), pieces = one.n === 1 ? "1 Teil" : one.n + " Teile"
        return { id: one.id, name: set.name, text: set.text, n: one.n, pieces, steps: set.steps.map(step => ({ n: step.n, on: one.n >= step.n, text: statLines(step.stats).map(line => line.text).concat(step.fx ? ["«" + SET_FX[step.fx].name + "»: " + SET_FX[step.fx].text] : []).join(", ") })) }
    })
}
// Page "Character". extra: all other values that are not zero, each with an id for explain()
export function heroView(state) {
    const hero = state.hero, s = heroStats(state), from = origin(hero.origin), need = xpToNext(hero), capped = hero.level >= LEVEL_CAP, sick = radStep(hero.rad), shown = ["hp", "hpp", "armor", "armorp", "apmax", "ausw", "trag", "modul"]
    const abilities = []
    for (const one of TALENTS) if (one.grants && rankOf(hero, one.id)) abilities.push(Object.assign({ talent: one.name, tree: one.tree }, abilityInfo(one.grants)))
    return {
        name: hero.name, face: hero.face, level: hero.level, title: "Stufe " + hero.level, origin: { id: from.id, name: from.name, text: from.text, trait: { name: from.trait.name, text: from.trait.text, lines: statLines(from.trait.stats) } },
        xp: { have: hero.xp, need, share: clamp(hero.xp / need, 0, 1), text: thousands(hero.xp) + " von " + thousands(need), goal: capped ? "bis zum Meisterpunkt" : "bis Stufe " + (hero.level + 1) },
        attrPoints: hero.attrPoints, talentPoints: hero.talentPoints, masteryPoints: hero.masteryPoints, hp: { have: hero.hp, max: s.hpMax, share: clamp(hero.hp / s.hpMax, 0, 1), text: thousands(hero.hp) + " von " + thousands(s.hpMax) },
        attrs: ATTRIBUTES.map(one => { const next = nextAttribute(one.id, hero.attrs[one.id]), reason = attributeBlocked(hero, one.id); return { id: one.id, name: one.name, text: one.text, value: hero.attrs[one.id], lines: statLines(attributeStats(one.id, hero.attrs[one.id])), gain: next.gain, step: next.step, can: !reason, reason } }),
        values: mainValues(s), resist: DAMAGE.concat([{ id: "strahl", name: "Strahlung" }]).map(one => ({ id: "res_" + one.id, name: "Schutz vor " + one.name, text: comma(s.res[one.id]) + " %", value: s.res[one.id] })),
        extra: STATS.filter(one => s.all[one.id] && shown.indexOf(one.id) < 0 && one.id.indexOf("res_") !== 0).map(one => ({ id: one.id, name: one.name, text: signed(s.all[one.id]) + (one.unit === "%" ? " %" : one.unit), good: isGood(one.id, s.all[one.id]) })).concat(s.all.modul ? [{ id: "modul", name: "Vorteile von Modulen", text: signed(s.all.modul) + " %", good: true }] : []),
        load: { weight: s.weight, carry: s.carry, share: s.load, state: s.burden, text: kg(s.weight) + " von " + kg(s.carry), note: s.burden === "leicht" ? "" : statLines(s.burden === "schwer" ? LOAD.heavyStats : LOAD.overStats).map(one => one.text).join(", ") },
        rad: { value: hero.rad, id: sick ? sick.id : null, name: sick ? RAD_TEXT[sick.id].name : "Unauffällig", text: sick ? RAD_TEXT[sick.id].text : "Der Zähler knackt nur aus Gewohnheit.", lines: sick ? statLines(sick.stats) : [], next: (RAD_STEPS.filter(one => one.at > hero.rad)[0] || { at: 0 }).at },
        abilities, sets: setViews(s), rules: Object.keys(s.rules).map(id => { const one = TALENTS.filter(each => each.rule === id)[0]; return { id, name: one.name, text: ruleText(id, hero.talents[one.id]) } }),
        trees: TREES.map(one => ({ id: one.id, name: one.name, points: treePoints(hero, one.id) })), mastery: capped || masteryEarned(hero) ? MASTERIES.map(one => masteryLine(hero, one)) : [], masteryFrom: LEVEL_CAP, respec: state.goods && state.base ? respecView(state) : null
    }
}
function masteryLine(hero, one) {
    const n = hero.mastery[one.id] || 0
    return { id: one.id, name: one.name, text: one.text, n, lines: n ? statLines(masteryStats(one.id, n)) : [], next: statLines(masteryStats(one.id, n + 1)), can: hero.masteryPoints > 0 }
}

// ---- Check of a saved section: "" or what is wrong. Never throws.

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
export function checkHero(hero) {
    if (!isMap(hero)) return "Spielfigur fehlt"
    if (typeof hero.name !== "string" || !hero.name || hero.name.length > NAME_MAX || typeof hero.face !== "string" || !origin(hero.origin)) return "Name oder Herkunft unbekannt"
    if (!isWhole(hero.level, 1, LEVEL_CAP) || !isWhole(hero.xp, 0, 1e9) || !isWhole(hero.attrPoints, 0, 99) || !isWhole(hero.talentPoints, 0, 99) || !isWhole(hero.masteryPoints, 0, 1e6)) return "Stufe oder Punkte ausserhalb der Grenzen"
    if (!(typeof hero.hp === "number" && hero.hp >= 0 && hero.hp < 1e6) || !(typeof hero.rad === "number" && hero.rad >= 0 && hero.rad <= 100) || !(hero.part === undefined || (typeof hero.part === "number" && hero.part >= 0 && hero.part < 1))) return "Zustand ausserhalb der Grenzen"
    if (!isMap(hero.attrs) || !ATTRIBUTES.every(one => isWhole(hero.attrs[one.id], ATTR.lo, ATTR.hi))) return "Attribute ausserhalb der Grenzen"
    if (!isMap(hero.talents) || !Object.keys(hero.talents).every(id => talent(id) && isWhole(hero.talents[id], 1, talent(id).ranks))) return "Unbekanntes Talent"
    if (!isMap(hero.mastery) || !Object.keys(hero.mastery).every(id => mastery(id) && isWhole(hero.mastery[id], 0, 1e6))) return "Unbekannte Meisterschaft"
    if (!isMap(hero.equip)) return "Ausrüstung fehlt"
    for (const slot of EQUIP) {
        const item = hero.equip[slot]
        if (item === null) continue
        if (checkItem(item) || slotsFor(item).indexOf(slot) < 0) return "Ausrüstung am falschen Platz"
    }
    if (!hero.equip[hero.active] || HANDS.indexOf(hero.active) < 0) return "Keine Waffe in der Hand"
    if (!Array.isArray(hero.belt) || hero.belt.length !== BELT_SLOTS || !hero.belt.every(one => one === null || (isMap(one) && use(one.id) && isWhole(one.n, 0, use(one.id).stack)))) return "Gürtel unbrauchbar"
    return ""
}
// Slots on the character that an item fits. Modules: none
export function slotsFor(item) {
    if (item.k === "w") return weaponClass(weapon(item.base).cls).hand
    if (item.k !== "g") return []
    const slot = gear(item.base).slot
    return slot === "zub" ? ["zub1", "zub2"] : [slot]
}
const SLOT_NAMES = { prim: "Primärwaffe", sek: "Sekundärwaffe", nah: "Nahkampf", zub1: "Zubehör 1", zub2: "Zubehör 2" }
export function slotName(slot) {
    if (SLOT_NAMES[slot]) return SLOT_NAMES[slot]
    for (const one of GEAR_SLOTS) if (one.id === slot) return one.name
    return ""
}
