// Luggage: storage and backpack, equipping, modules, templates, loadouts, belt and all the lists for them.
//
// There is always exactly one reachable list: stash.items at the base, trip.items on an expedition. Both are called "luggage" here.
// Rule above all: no item comes into being or disappears. Modules are either in the luggage or in exactly one weapon.
// Besides the ids (mods), templates also remember base forms (bases), loadouts remember names (names) besides the ids (uids).
// That way a message can say what is missing, even if the piece no longer exists.
import { clamp, comma, isWhole, plural, quoted as named, round1 } from "./kern.mjs"
import { BELT_SLOTS, LOAD, POWER_GAP, SAVED_SETS } from "./balance/held.mjs"
import { EQUIP, USES, setOf, use } from "./data/ausruestung.mjs"
import { AMMO, weapon, weaponClass } from "./data/waffen.mjs"
import { SLOTS, mod } from "./data/module.mjs"
import { STATS, statText } from "./werte.mjs"
import { storeSize } from "./data/basis.mjs"
import { attach, compareItems, fits, fittedOf, gearStats, itemName, itemView, modText, powerOf, rarityOf, shortName, situationRows, valueOf, weaponStats } from "./gegenstand.mjs"
import { cleanName, fitLife, heroStats, kgOf, slotName, slotsFor } from "./held.mjs"

const HANDS = ["prim", "sek", "nah"], TWIN = { zub1: "zub2", zub2: "zub1" }
// Legendary items already carry quotation marks in their name
const quoted = item => named(itemName(item))
const modSlotName = id => { for (const one of SLOTS) if (one.id === id) return one.name; return "" }

export const bagOf = state => state.trip ? state.trip.items : state.stash.items
const at = (list, id) => { for (let i = 0; i < list.length; i++) if (list[i].id === id) return i; return -1 }
const wornSlot = (hero, id) => { for (const slot of EQUIP) if (hero.equip[slot] && hero.equip[slot].id === id) return slot; return "" }
// Item worn or in the luggage, otherwise null
export function itemOf(state, id) {
    const slot = wornSlot(state.hero, id), i = at(bagOf(state), id)
    return slot ? state.hero.equip[slot] : i >= 0 ? bagOf(state)[i] : null
}
const missing = (state, id) => state.trip && at(state.stash.items, id) >= 0 ? "Das liegt in der Basis." : "Das hast du nicht bei dir."
const busy = d => d.battle ? "Mitten im Kampf ist dafür keine Zeit." : ""

// ---- Space and weight

// where: "lager" | "rucksack" · used, max, free: slots in storage (on the road only weight counts, max and free are then null) · state: "leicht" | "schwer" | "zuviel"
// stats: heroStats(state), if already computed
export function capacity(state, stats) {
    const s = stats || heroStats(state, { weapons: false }), used = bagOf(state).length, home = !state.trip, max = home ? storeSize(state.base) : null
    return {
        where: home ? "lager" : "rucksack", used, max, free: home ? Math.max(0, max - used) : null, full: home && used >= max, weight: s.weight, carry: s.carry, load: s.load, state: s.burden, over: s.burden === "zuviel",
        text: home ? used + " von " + max + " Plätzen" : comma(s.weight) + " von " + comma(s.carry) + " kg",
        note: s.burden === "zuviel" ? "Du trägst " + comma(round1(s.weight - s.carry)) + " kg zu viel. So geht es nicht weiter." : s.burden === "schwer" ? "Ab " + Math.round(LOAD.heavy * 100) + " % der Tragfähigkeit wirst du langsamer." : home && used >= max ? "Das Lager ist voll." : ""
    }
}
const FULL = "Das Lager ist voll. Verkaufe oder zerlege zuerst etwas."
// Does the storage grow beyond its limit? It may always become less.
const overfull = (d, before) => !d.trip && d.stash.items.length > before && d.stash.items.length > storeSize(d.base)

// ---- Equipping

// Slot that equipping picks without a choice: an identical accessory replaces itself, otherwise the first free one, otherwise the weapon in hand
function chooseSlot(hero, item) {
    const slots = slotsFor(item)
    for (const slot of slots) if (TWIN[slot] && hero.equip[slot] && hero.equip[slot].base === item.base) return slot
    for (const slot of slots) if (!hero.equip[slot]) return slot
    return slots.indexOf(hero.active) >= 0 ? hero.active : slots[0]
}
// Accessories do not work twice: is the same base form already in the other slot?
const doubled = (equip, slot, item) => !!TWIN[slot] && !!equip[TWIN[slot]] && equip[TWIN[slot]].id !== item.id && equip[TWIN[slot]].base === item.base
function keepActive(hero) {
    if (!hero.equip[hero.active]) for (const slot of HANDS) if (hero.equip[slot]) { hero.active = slot; return }
}
function setNews(before, after, out) {
    for (const one of after) {
        const old = before.filter(each => each.id === one.id)[0], reached = one.steps.filter(n => !old || old.steps.indexOf(n) < 0)
        if (reached.length) out.push({ kind: "set", id: one.id, n: one.n, text: "Set «" + setOf(one.id).name + "»: " + one.n + " Teile, die Wirkung ab " + reached[reached.length - 1] + " Teilen gilt." })
    }
}
// Performs a change and updates hit points, the held weapon and set messages
function dressed(d, out, change) {
    const before = heroStats(d, { weapons: false })
    change()
    keepActive(d.hero)
    fitLife(d, before.hpMax)
    setNews(before.sets, heroStats(d, { weapons: false }).sets, out)
}
function wear(d, action, out) {
    const hero = d.hero, bag = bagOf(d), from = wornSlot(hero, action.id), index = from ? -1 : at(bag, action.id)
    if (!from && index < 0) return missing(d, action.id)
    const item = from ? hero.equip[from] : bag[index], slots = slotsFor(item)
    if (!slots.length) return "Module gehören an eine Waffe, nicht an dich."
    if (from && !action.slot) return quoted(item) + " trägst du schon."
    const slot = action.slot || chooseSlot(hero, item)
    if (slots.indexOf(slot) < 0) return quoted(item) + " gehört an einen anderen Platz: " + slots.map(slotName).join(" oder ") + "."
    if (from === slot) return quoted(item) + " trägst du schon."
    const old = hero.equip[slot]
    if (!from && doubled(hero.equip, slot, item)) return "Dieselbe Art Zubehör trägst du schon: " + quoted(hero.equip[TWIN[slot]]) + ". Zweimal wirkt sie nicht."
    dressed(d, out, () => {
        hero.equip[slot] = item
        if (from) hero.equip[from] = old
        else if (old) bag[index] = old
        else bag.splice(index, 1)
    })
    out.push({ kind: "angelegt", id: item.id, slot, removed: from || !old ? null : old.id, text: from ? quoted(item) + " ist jetzt am Platz " + slotName(slot) + "." : quoted(item) + " angelegt" + (old ? ", " + quoted(old) + " liegt im " + (d.trip ? "Rucksack" : "Lager") + "." : ".") })
}
const armed = equip => HANDS.filter(slot => equip[slot]).length
function takeOff(d, action, out) {
    const hero = d.hero, item = EQUIP.indexOf(action.slot) >= 0 ? hero.equip[action.slot] : null, before = bagOf(d).length
    if (!item) return "An diesem Platz ist nichts."
    if (item.k === "w" && armed(hero.equip) < 2) return "Eine Waffe behältst du. Das Ödland fragt nicht, ob du gerade Pause hast."
    if (!d.trip && before + 1 > storeSize(d.base)) return FULL
    dressed(d, out, () => { hero.equip[action.slot] = null; bagOf(d).push(item) })
    out.push({ kind: "abgelegt", id: item.id, slot: action.slot, text: quoted(item) + " abgelegt." })
}

// ---- Modules

// Weapon worn or in the luggage, together with a function that replaces it
function weaponAt(d, id) {
    const slot = wornSlot(d.hero, id), bag = bagOf(d), i = slot ? -1 : at(bag, id), item = slot ? d.hero.equip[slot] : i >= 0 ? bag[i] : null
    return item && item.k === "w" ? { item, put: next => { if (slot) d.hero.equip[slot] = next; else bag[at(bag, id)] = next } } : null
}
// Accessible weapon that this module is in
function holderOf(state, id) {
    const all = bagOf(state).concat(HANDS.map(slot => state.hero.equip[slot]).filter(one => one))
    for (const one of all) if (one.k === "w") for (const slot of Object.keys(one.mods)) if (one.mods[slot] && one.mods[slot].id === id) return one
    return null
}
const partIn = (item, id) => { for (const slot of Object.keys(item.mods)) if (item.mods[slot] && item.mods[slot].id === id) return item.mods[slot]; return null }
const partOf = (state, id) => { const holder = holderOf(state, id); return holder ? partIn(holder, id) : null }
const inStash = (state, id) => state.stash.items.some(one => one.id === id || (one.k === "w" && !!partIn(one, id)))
const refund = (d, item, n) => { const kind = weapon(item.base).ammo; if (n > 0 && kind) d.goods.ammo[kind] = (d.goods.ammo[kind] || 0) + n }
function change(d, action, out) {
    const place = weaponAt(d, action.weapon), bag = bagOf(d), before = bag.length
    if (!place) return missing(d, action.weapon)
    const index = action.mod === null || action.mod === undefined ? -1 : at(bag, action.mod)
    if (index < 0 && action.mod !== null && action.mod !== undefined) {
        const holder = holderOf(d, action.mod)
        return !holder ? missing(d, action.mod) : holder.id === action.weapon ? "Dieses Modul ist schon angebaut." : "Dieses Modul steckt in " + quoted(holder) + "."
    }
    const part = index < 0 ? null : bag[index]
    if (!part && !place.item.mods[action.slot]) return "An diesem Platz ist kein Modul."
    const made = attach(place.item, action.slot, part)
    if (made.error) return made.error
    if (!part && !d.trip && before + 1 > storeSize(d.base)) return FULL
    dressed(d, out, () => {
        if (part) { if (made.removed) bag[index] = made.removed; else bag.splice(index, 1) } else bag.push(made.removed)
        place.put(made.weapon)
        refund(d, place.item, made.spare)
    })
    out.push({ kind: "modul", weapon: place.item.id, slot: action.slot, mod: part ? part.id : null, base: part ? part.base : null, removed: made.removed ? made.removed.id : null, text: part ? "«" + mod(part.base).name + "» sitzt an " + quoted(place.item) + "." : "«" + mod(made.removed.base).name + "» abgebaut." })
}

const spot = action => isWhole(action.at, 0, SAVED_SETS - 1) ? "" : "Diesen Platz gibt es nicht."
function savePreset(d, action, out) {
    const place = weaponAt(d, action.weapon)
    if (spot(action) || !place) return spot(action) || missing(d, action.weapon)
    const mods = {}, bases = {}
    for (const slot of Object.keys(place.item.mods)) { const part = place.item.mods[slot]; mods[slot] = part ? part.id : null; if (part) bases[slot] = part.base }
    const preset = { name: cleanName(action.name, "Vorlage " + (action.at + 1)), mods, bases }
    place.put(Object.assign({}, place.item, { presets: place.item.presets.map((one, i) => i === action.at ? preset : one) }))
    out.push({ kind: "vorlage", weapon: place.item.id, at: action.at, text: "Vorlage «" + preset.name + "» gesichert." })
}
// Looks up the remembered module for each slot of the template, otherwise the best one of the same type from the luggage
function planPreset(state, item, preset) {
    const bag = bagOf(state), taken = {}, plan = { parts: [], lost: [], swapped: [] }
    for (const slot of Object.keys(item.mods)) {
        const want = preset.mods[slot], now = item.mods[slot]
        if (want === null || want === undefined) { if (now) plan.parts.push({ slot, part: null }); continue }
        if (now && now.id === want) continue
        let part = bag[at(bag, want)] || null
        const base = preset.bases ? preset.bases[slot] : null
        if (!part && base) {
            if (now && now.base === base) continue
            for (const one of bag) if (one.k === "m" && one.base === base && !taken[one.id] && (!part || one.q > part.q)) part = one
            if (part) plan.swapped.push("«" + mod(base).name + "»")
        }
        if (part && fits(item, slot, part)) part = null
        if (part) { taken[part.id] = true; plan.parts.push({ slot, part }); continue }
        const holder = holderOf(state, want), name = base ? "«" + mod(base).name + "»" : holder ? "«" + mod(partIn(holder, want).base).name + "»" : modSlotName(slot)
        plan.lost.push(holder ? name + " steckt in " + quoted(holder) : state.trip && inStash(state, want) ? name + " liegt in der Basis" : name + " ist nicht mehr da")
    }
    return plan
}
function loadPreset(d, action, out) {
    const place = weaponAt(d, action.weapon)
    if (spot(action) || !place) return spot(action) || missing(d, action.weapon)
    const preset = place.item.presets[action.at]
    if (!preset) return "An diesem Platz ist keine Vorlage gesichert."
    const plan = planPreset(d, place.item, preset), lost = plan.lost.length ? plan.lost.join(", ") + "." : ""
    if (!plan.parts.length) return lost ? "Von «" + preset.name + "» lässt sich nichts anbauen: " + lost : "«" + preset.name + "» ist schon angebaut."
    const bag = bagOf(d), before = bag.length
    dressed(d, out, () => {
        let item = place.item
        // First take everything off, then put everything on: that way the ammunition fits the finished magazine at the end
        for (const one of plan.parts) if (item.mods[one.slot]) { const made = attach(item, one.slot, null); item = Object.assign({}, made.weapon, { rounds: item.rounds }); bag.push(made.removed) }
        for (const one of plan.parts) if (one.part) { item = Object.assign({}, attach(item, one.slot, one.part).weapon, { rounds: item.rounds }); bag.splice(at(bag, one.part.id), 1) }
        const room = weaponStats(item).mag, spare = Math.max(0, item.rounds - room)
        if (spare) item = Object.assign({}, item, { rounds: room })
        refund(d, item, spare)
        place.put(item)
    })
    if (overfull(d, before)) return FULL
    const same = plan.swapped.length ? " Gleiche Bauart statt des alten Stücks: " + plan.swapped.join(", ") + "." : ""
    out.push({ kind: "vorlage", weapon: place.item.id, at: action.at, lost: plan.lost, text: (lost ? "«" + preset.name + "» teilweise angebaut. Es fehlt: " + lost : "«" + preset.name + "» angebaut.") + same })
}

// ---- Loadouts

function saveSet(d, action, out) {
    if (spot(action)) return spot(action)
    const uids = {}, names = {}
    for (const slot of EQUIP) { const item = d.hero.equip[slot]; uids[slot] = item ? item.id : null; if (item) names[slot] = itemName(item) }
    const name = cleanName(action.name, "Satz " + (action.at + 1))
    d.stash.loadouts[action.at] = { name, uids, names, active: d.hero.active }
    out.push({ kind: "satz", at: action.at, text: "Ausrüstungssatz «" + name + "» gesichert." })
}
// New assignment: what is there gets equipped, empty slots become empty, for missing items the current one stays.
function planSet(state, saved) {
    const pool = {}, next = {}, lost = [], used = {}
    for (const one of bagOf(state)) pool[one.id] = one
    for (const slot of EQUIP) if (state.hero.equip[slot]) pool[state.hero.equip[slot].id] = state.hero.equip[slot]
    const gaps = []
    for (const slot of EQUIP) {
        const id = saved.uids[slot], item = id ? pool[id] : null
        next[slot] = null
        if (item && slotsFor(item).indexOf(slot) >= 0 && !used[id]) { next[slot] = item; used[id] = true } else if (id) {
            gaps.push(slot)
            const name = saved.names && saved.names[slot] ? "«" + saved.names[slot] + "»" : slotName(slot)
            lost.push(name + (state.trip && at(state.stash.items, id) >= 0 ? " liegt in der Basis" : " ist nicht mehr da"))
        }
    }
    for (const slot of gaps) { const old = state.hero.equip[slot]; if (old && !used[old.id] && !doubled(next, slot, old)) { next[slot] = old; used[old.id] = true } }
    // A loadout without a single available weapon does not leave you empty-handed
    if (!armed(next)) for (const slot of HANDS) { const old = state.hero.equip[slot]; if (old && !used[old.id]) { next[slot] = old; used[old.id] = true; break } }
    return { next, lost, changed: EQUIP.some(slot => (next[slot] ? next[slot].id : 0) !== (state.hero.equip[slot] ? state.hero.equip[slot].id : 0)) }
}
function loadSet(d, action, out) {
    if (spot(action)) return spot(action)
    const saved = d.stash.loadouts[action.at]
    if (!saved) return "An diesem Platz ist kein Ausrüstungssatz gesichert."
    const plan = planSet(d, saved), lost = plan.lost.length ? plan.lost.join(", ") + "." : ""
    if (!plan.changed) return lost ? "Von «" + saved.name + "» lässt sich nichts anlegen: " + lost : "«" + saved.name + "» trägst du schon."
    const bag = bagOf(d), before = bag.length, hero = d.hero
    dressed(d, out, () => {
        const worn = {}
        for (const slot of EQUIP) if (plan.next[slot]) worn[plan.next[slot].id] = true
        const kept = bag.filter(one => !worn[one.id])
        for (const slot of EQUIP) if (hero.equip[slot] && !worn[hero.equip[slot].id]) kept.push(hero.equip[slot])
        bag.length = 0
        for (const one of kept) bag.push(one)
        hero.equip = plan.next
        if (saved.active && hero.equip[saved.active]) hero.active = saved.active
    })
    if (overfull(d, before)) return FULL
    out.push({ kind: "satz", at: action.at, lost: plan.lost, text: lost ? "«" + saved.name + "» teilweise angelegt. Es fehlt: " + lost : "«" + saved.name + "» angelegt." })
}

// ---- Belt. What is in it has been taken from supplies: at the base from goods.uses, on the road from trip.goods.uses.

const supply = d => d.trip ? d.trip.goods.uses : d.goods.uses
const give = (uses, id, n) => { if (n > 0) uses[id] = (uses[id] || 0) + n }
function grab(uses, id, most) {
    const n = Math.min(most, uses[id] || 0)
    if (n > 0) { uses[id] -= n; if (!uses[id]) delete uses[id] }
    return n
}
// Refills the chosen pouches from supplies. To be called before every expedition and after the return.
export function fillBelt(d) {
    for (const one of d.hero.belt) if (one) one.n += grab(supply(d), one.id, use(one.id).stack - one.n)
}
function pack(d, action, out) {
    const belt = d.hero.belt, uses = supply(d), id = action.id === undefined ? null : action.id
    if (!isWhole(action.at, 0, BELT_SLOTS - 1)) return "Dieses Fach gibt es am Gürtel nicht."
    const old = belt[action.at]
    if (id === null) {
        if (!old) return "Dieses Fach ist schon leer."
        give(uses, old.id, old.n)
        belt[action.at] = null
        out.push({ kind: "guertel", at: action.at, id: null, text: "«" + use(old.id).name + "» aus dem Gürtel genommen." })
        return
    }
    const what = use(id)
    if (!what || !what.stack) return what ? "«" + what.name + "» gehört nicht an den Gürtel." : "Das kennst du nicht."
    for (let i = 0; i < belt.length; i++) if (belt[i] && belt[i].id === id) {
        if (i === action.at && belt[i].n >= what.stack) return "Dieses Fach ist voll."
        if (i === action.at) break
        const moved = belt[i]
        belt[i] = old
        belt[action.at] = moved
        out.push({ kind: "guertel", at: action.at, id, text: "«" + what.name + "» steckt jetzt in Fach " + (action.at + 1) + "." })
        return
    }
    if (!uses[id] && !(old && old.id === id)) return "Du hast nichts davon im Vorrat."
    if (old && old.id === id) {
        const more = grab(uses, id, what.stack - old.n)
        if (!more) return "Mehr davon ist nicht im Vorrat."
        old.n += more
    } else {
        if (old) give(uses, old.id, old.n)
        belt[action.at] = { id, n: grab(uses, id, what.stack) }
    }
    out.push({ kind: "guertel", at: action.at, id, text: belt[action.at].n + " × «" + what.name + "» am Gürtel." })
}

// ---- Actions

const ALL = ["hero", "stash", "goods", "trip"]
const act = (parts, run) => ({ parts, run(d, action, out) { return busy(d) || run(d, action, out) } })
export const ACTIONS = {
    "inv.anlegen": act(ALL, wear),
    "inv.ablegen": act(ALL, takeOff),
    "inv.liebling": act(ALL, (d, action, out) => {
        const item = itemOf(d, action.id) || partOf(d, action.id)
        if (!item) return missing(d, action.id)
        item.fav = !item.fav
        out.push({ kind: "liebling", id: item.id, on: item.fav, text: quoted(item) + (item.fav ? " ist jetzt ein Liebling und wird nie versehentlich verkauft oder zerlegt." : " ist kein Liebling mehr.") })
    }),
    "inv.modul": act(ALL, change),
    "inv.vorlage.sichern": act(ALL, savePreset),
    "inv.vorlage.laden": act(ALL, loadPreset),
    "inv.set.sichern": act(["stash"], saveSet),
    "inv.set.laden": act(ALL, loadSet),
    "inv.guertel": act(["hero", "goods", "trip"], pack),
    "inv.waffe": act(["hero"], (d, action, out) => {
        if (HANDS.indexOf(action.active) < 0 || !d.hero.equip[action.active]) return "An diesem Platz ist keine Waffe."
        if (d.hero.active === action.active) return quoted(d.hero.equip[action.active]) + " hältst du schon in der Hand."
        d.hero.active = action.active
        out.push({ kind: "waffe", slot: action.active, text: quoted(d.hero.equip[action.active]) + " ist griffbereit." })
    })
}

// ---- Lists

const SORTS = ["neu", "staerke", "stufe", "seltenheit", "gewicht", "wert"]
const FILTERS = {
    alle: () => true, waffen: one => one.k === "w", module: one => one.k === "m", kleidung: one => one.k === "g" && slotsFor(one)[0] !== "zub1", zubehoer: one => one.k === "g" && slotsFor(one)[0] === "zub1", lieblinge: one => !!one.fav
}
const KIND_ORDER = { w: 0, g: 1, m: 2 }
const levelOf = item => item.k === "m" ? 0 : item.lv
const compareTo = (now, before) => now > before * (1 + POWER_GAP) + 1e-6 ? 1 : now < before * (1 - POWER_GAP) - 1e-6 ? -1 : 0
// Short line below the name. s: values of the item, null for modules
function shortText(item, s, bonus) {
    if (item.k === "m") return modText(item, bonus)
    if (item.k === "w") return (s.shots > 1 ? s.shots + " × " : "") + Math.round(s.min) + "–" + Math.round(s.max) + " Schaden, " + comma(s.ap) + " AP, " + (s.sure ? "verfehlt nie" : Math.round(s.acc) + " % Präzision")
    const plates = round1(s.armor + (s.stats.armor || 0)), out = []
    if (plates > 0) out.push("Rüstung " + comma(plates))
    if (s.broken) out.push("beschädigt")
    for (const one of STATS) if (out.length < 3 && one.id !== "armor" && s.stats[one.id]) out.push(statText(one.id, s.stats[one.id]))
    return out.join(", ")
}
const artOf = item => (item.k === "w" ? "waffen/k/" : "dinge/") + item.base + ".png"
const kindOf = item => item.k === "w" ? weaponClass(weapon(item.base).cls).name : item.k === "m" ? modSlotName(mod(item.base).slot) : slotName(slotsFor(item)[0]).replace(" 1", "")
function rowOf(item, bonus) {
    const s = item.k === "w" ? weaponStats(item, bonus) : item.k === "g" ? gearStats(item) : null
    return {
        id: item.id, k: item.k, base: item.base, title: itemName(item), short: shortName(item), kind: kindOf(item), rarity: rarityOf(item), lv: levelOf(item), text: shortText(item, s, bonus), kg: kgOf(item), value: valueOf(item), fav: !!item.fav, art: artOf(item),
        dur: s && s.durMax ? { have: Math.ceil(s.dur), max: s.durMax, share: clamp(s.dur / s.durMax, 0, 1), broken: s.durMax > 0 && s.dur <= 0 } : null, mods: item.k === "w" ? Object.keys(item.mods).filter(slot => item.mods[slot]).length : 0, fitted: item.k === "w" ? fittedOf(item) : null
    }
}
// The player character's bonus without the contribution of one slot. This is used to compare two pieces for the same slot fairly.
export const bonusWithout = (state, slot) => heroStats(state, { without: slot, weapons: false }).all

// wish: { from: "lager"|"rucksack", sort, filter, slot: slot on the character or module slot, cls: weapon class, page, per }
// from is only information for the heading: exactly one list is ever reachable, on the road the backpack.
// rows: { id, k, base, title, kind, rarity, lv, text, kg, value, fav, art, dur, mods, better: 1|0|-1, slot, against } · better compares with what "Equip" would replace
// memo: empty object of a view. As long as it shows the same state, bonuses and strengths stay in it, and paging or re-sorting recomputes nothing.
export function listView(state, wish, memo) {
    const kept = memo && memo.of === state ? memo : Object.assign(memo || {}, { of: state, all: heroStats(state, { weapons: false }).all, bonuses: {}, powers: {} })
    const ask = wish || {}, away = !!state.trip, bag = ask.from === "lager" && away ? state.stash.items : bagOf(state), sort = SORTS.indexOf(ask.sort) >= 0 ? ask.sort : "neu", filter = FILTERS[ask.filter] ? ask.filter : "alle", hero = state.hero, all = kept.all, bonuses = kept.bonuses, powers = kept.powers
    const bonusAt = slot => { if (!bonuses[slot]) bonuses[slot] = hero.equip[slot] ? bonusWithout(state, slot) : all; return bonuses[slot] }
    const target = item => ask.slot && slotsFor(item).indexOf(ask.slot) >= 0 ? ask.slot : slotsFor(item).length ? chooseSlot(hero, item) : ""
    const power = item => { const slot = target(item), key = slot + item.id; if (powers[key] === undefined) powers[key] = powerOf(item, slot ? bonusAt(slot) : all); return powers[key] }
    const list = bag.filter(one => FILTERS[filter](one) && (!ask.slot || slotsFor(one).indexOf(ask.slot) >= 0 || (one.k === "m" && mod(one.base).slot === ask.slot)) && (!ask.cls || (one.k === "w" ? weapon(one.base).cls === ask.cls : one.k === "m" && mod(one.base).fits.indexOf(ask.cls) >= 0)))
    const keys = {
        neu: () => 0, staerke: one => power(one) - 1e6 * KIND_ORDER[one.k], stufe: one => levelOf(one) * 10 + (one.k === "m" ? one.q : 5), seltenheit: one => rarityOf(one).id, gewicht: kgOf, wert: valueOf
    }, key = {}
    for (const one of list) key[one.id] = keys[sort](one)
    list.sort((a, b) => key[b.id] - key[a.id] || b.id - a.id)
    const per = ask.per > 0 ? Math.floor(ask.per) : Math.max(1, list.length), pages = Math.max(1, Math.ceil(list.length / per)), page = clamp(Math.floor(ask.page || 0), 0, pages - 1)
    const rows = list.slice(page * per, page * per + per).map(one => {
        const slot = target(one), worn = slot ? hero.equip[slot] : null
        return Object.assign(rowOf(one, slot ? bonusAt(slot) : all), { slot, against: worn ? itemName(worn) : "", better: !slot ? 0 : worn ? compareTo(power(one), powerOf(worn, bonusAt(slot))) : 1 })
    })
    return { rows, total: list.length, of: bag.length, page, pages, sort, filter, text: list.length ? plural(list.length, "Gegenstand", "Gegenstände") : bag.length ? "Nichts davon ist hier." : away ? "Der Rucksack ist leer." : "Das Lager ist leer." }
}
// The eleven slots in display order. stats: heroStats(state), if already computed
export function equipView(state, stats) {
    const hero = state.hero, all = (stats || heroStats(state, { weapons: false })).all
    return EQUIP.map(slot => { const item = hero.equip[slot]; return { slot, name: slotName(slot), item: item ? rowOf(item, all) : null, active: slot === hero.active, weapon: HANDS.indexOf(slot) >= 0 } })
}

// ---- Detail view with comparison

// State as if item were already in slot. The weight in the backpack is correct in it.
function tryOn(state, item, slot) {
    const equip = Object.assign({}, state.hero.equip), old = equip[slot]
    equip[slot] = item
    const next = Object.assign({}, state, { hero: Object.assign({}, state.hero, { equip }) })
    if (state.trip) next.trip = Object.assign({}, state.trip, { items: state.trip.items.filter(one => one.id !== item.id).concat(old ? [old] : []) })
    return next
}
const row = (id, name, now, before, show, good) => now === before ? null : { id, name, now: show(now), before: show(before), text: (now > before ? "+" : "−") + show(Math.abs(round1(now - before))), better: (now > before ? 1 : -1) * good }
// What changes for the player character if next applies instead of state. Lines like compareItems
export function heroChange(state, next) {
    const a = heroStats(next), b = heroStats(state), out = [
        row("hp", "Lebenspunkte", a.hpMax, b.hpMax, comma, 1), row("ap", "Aktionspunkte je Runde", a.apMax, b.apMax, comma, 1), row("armor", "Rüstung", a.armor, b.armor, comma, 1), row("ausw", "Ausweichen", a.ausw, b.ausw, v => comma(v) + " %", 1),
        row("trag", "Tragfähigkeit", a.carry, b.carry, v => comma(v) + " kg", 1), row("kg", "Getragenes Gewicht", a.weight, b.weight, v => comma(v) + " kg", -1)
    ]
    for (const slot of HANDS) if (a.weapon[slot] && b.weapon[slot] && next.hero.equip[slot].id === state.hero.equip[slot].id) out.push(row("perAp_" + slot, a.weapon[slot].name + ": Schaden je Aktionspunkt", round1(a.weapon[slot].perAp), round1(b.weapon[slot].perAp), comma, 1))
    const pieces = {}
    for (const one of b.sets) pieces[one.id] = [one, null]
    for (const one of a.sets) pieces[one.id] = [pieces[one.id] ? pieces[one.id][0] : null, one]
    for (const id of Object.keys(pieces)) {
        const before = pieces[id][0] ? pieces[id][0].n : 0, now = pieces[id][1] ? pieces[id][1].n : 0
        if (before !== now) out.push({ id: "set_" + id, name: "Set «" + setOf(id).name + "»", now: plural(now, "Teil", "Teile"), before: plural(before, "Teil", "Teile"), text: (now > before ? "+" : "−") + Math.abs(now - before), better: now > before ? 1 : -1 })
    }
    return out.filter(one => one)
}
// A find without modules is measured against a weapon full of modules. You should see that, because they can be moved over
const fittedText = item => { const n = item.k === "w" ? Object.keys(item.mods).filter(slot => item.mods[slot]).length : 0; return n ? "mit " + plural(n, "Modul", "Modulen") : "" }
// wish: { id, slot } · slot missing: the slot that "Equip" picks. null if the item is not reachable
// → { item: itemView, worn: slot or "", slot, slots: [{ slot, name, chosen, title }], against, mounts, rows, hero, situations, reason: why equipping is not possible }
//   mounts: only for modules, up to three of your weapons that it fits: [{ id, slot, name, title, base, mods: { slot: id }, old: name of the module that makes way, or "", rows: values before and after }]
export function detailView(state, wish) {
    const hero = state.hero, item = itemOf(state, wish.id)
    if (!item) return null
    const worn = wornSlot(hero, item.id), options = slotsFor(item), slot = worn || (options.indexOf(wish.slot) >= 0 ? wish.slot : options.length ? chooseSlot(hero, item) : ""), bonus = slot ? bonusWithout(state, slot) : heroStats(state, { weapons: false }).all
    const old = worn || !slot ? null : hero.equip[slot], twice = !worn && slot && doubled(hero.equip, slot, item)
    return {
        item: itemView(item, bonus), worn, slot, slots: options.map(one => ({ slot: one, name: slotName(one), chosen: one === slot, title: hero.equip[one] ? itemName(hero.equip[one]) : "leer" })), against: old ? { id: old.id, title: itemName(old), fitted: fittedText(old), rarity: rarityOf(old) } : null,
        mounts: item.k === "m" ? mountsOf(state, item) : [], rows: worn || !slot ? [] : compareItems(item, old, bonus), hero: worn || !slot || twice ? [] : heroChange(state, tryOn(state, item, slot)), situations: item.k === "w" ? situationRows(item, old, bonus) : [],
        reason: busy(state) || (!slot ? "Module baust du in der Werkstatt an eine Waffe." : worn ? "Das trägst du gerade." : twice ? "Dieselbe Art Zubehör trägst du schon." : "")
    }
}

// ---- Workshop views

// Loose modules that fit this slot of the weapon
const matching = (bag, item, slot) => bag.filter(one => one.k === "m" && mod(one.base).slot === slot && !fits(item, slot, one))
const wornBonus = (state, id) => { const slot = wornSlot(state.hero, id); return slot ? bonusWithout(state, slot) : heroStats(state, { weapons: false }).all }
// Accessible weapons: the carried ones first
export const weaponsOf = state => HANDS.map(slot => state.hero.equip[slot]).filter(one => one).concat(bagOf(state).filter(one => one.k === "w").sort((a, b) => b.id - a.id))
export function mountsOf(state, part) {
    const slot = mod(part.base).slot
    return weaponsOf(state).filter(one => one.mods[slot] !== undefined && !fits(one, slot, part)).slice(0, 3).map(one => {
        const made = attach(one, slot, part).weapon, mods = {}
        for (const name of Object.keys(made.mods)) mods[name] = made.mods[name] ? made.mods[name].base : ""
        return { id: one.id, slot, name: weapon(one.base).name, title: itemName(one), base: one.base, mods, old: one.mods[slot] ? itemName(one.mods[slot]) : "", rows: compareItems(made, one, wornBonus(state, one.id)) }
    })
}
export function workbenchView(state, id) {
    const all = weaponsOf(state), item = all.filter(one => one.id === id)[0] || all[0]
    if (!item) return null
    const bonus = wornBonus(state, item.id), bag = bagOf(state)
    return {
        weapon: itemView(item, bonus), worn: wornSlot(state.hero, item.id), weapons: all.map(one => ({ id: one.id, title: itemName(one), base: one.base, rarity: rarityOf(one), slot: wornSlot(state.hero, one.id), chosen: one.id === item.id })),
        slots: Object.keys(item.mods).map(slot => ({ slot, name: modSlotName(slot), mod: item.mods[slot] ? rowOf(item.mods[slot], bonus) : null, options: matching(bag, item, slot).length })),
        presets: item.presets.map((one, i) => { const plan = one ? planPreset(state, item, one) : null; return { at: i, name: one ? one.name : "Platz " + (i + 1), saved: !!one, on: !!plan && !plan.parts.length && !plan.lost.length, lost: plan ? plan.lost : [], text: !one ? "Noch leer" : plan.lost.length ? "Es fehlt: " + plan.lost.join(", ") + "." : plan.parts.length ? plural(plan.parts.length, "Modul", "Module") + " anders als jetzt" : "Angebaut" } })
    }
}
// Suitable modules for a slot, the most useful first. wish: { weapon, slot, page, per }
export function moduleView(state, wish) {
    const item = itemOf(state, wish.weapon)
    if (!item || item.k !== "w" || item.mods[wish.slot] === undefined) return null
    const bonus = wornBonus(state, item.id), bare = attach(item, wish.slot, null).weapon, now = powerOf(item, bonus), empty = powerOf(bare, bonus)
    const list = matching(bagOf(state), item, wish.slot).map(one => ({ one, power: powerOf(attach(item, wish.slot, one).weapon, bonus) }))
    list.sort((a, b) => b.power - a.power || b.one.id - a.one.id)
    const per = wish.per > 0 ? Math.floor(wish.per) : Math.max(1, list.length), pages = Math.max(1, Math.ceil(list.length / per)), page = clamp(Math.floor(wish.page || 0), 0, pages - 1), part = item.mods[wish.slot]
    return {
        slot: wish.slot, name: modSlotName(wish.slot), now: part ? Object.assign(rowOf(part, bonus), { better: compareTo(now, empty) }) : null, total: list.length, page, pages,
        rows: list.slice(page * per, page * per + per).map(each => Object.assign(rowOf(each.one, bonus), { better: compareTo(each.power, now) })), text: list.length ? plural(list.length, "Modul passt", "Module passen") : "Kein passendes Modul " + (state.trip ? "im Rucksack." : "im Lager.")
    }
}
// Before and after for a module on a weapon. mod null: detach. wish: { weapon, slot, mod }
export function moduleChange(state, wish) {
    const item = itemOf(state, wish.weapon), part = wish.mod === null || wish.mod === undefined ? null : itemOf(state, wish.mod)
    if (!item || item.k !== "w" || (!part && wish.mod !== null && wish.mod !== undefined)) return null
    const bonus = wornBonus(state, item.id), made = attach(item, wish.slot, part), old = item.mods[wish.slot]
    if (made.error || (!part && !old)) return { ok: false, reason: made.error || "An diesem Platz ist kein Modul.", rows: [], situations: [], module: part ? itemView(part, bonus) : null, removed: null, spare: "" }
    const kind = weapon(item.base).ammo
    return {
        ok: true, reason: !part && capacity(state).full ? FULL : "", rows: compareItems(made.weapon, item, bonus), situations: situationRows(made.weapon, item, bonus), module: part ? itemView(part, bonus) : null, removed: old ? { id: old.id, title: itemName(old) } : null,
        spare: made.spare ? made.spare + " " + AMMO.filter(one => one.id === kind)[0].name + " zurück in den Vorrat" : ""
    }
}

// ---- Loadouts and belt

export const loadoutView = state => state.stash.loadouts.map((one, i) => {
    const plan = one ? planSet(state, one) : null
    return { at: i, name: one ? one.name : "Platz " + (i + 1), saved: !!one, on: !!plan && !plan.changed && !plan.lost.length, lost: plan ? plan.lost : [], text: !one ? "Noch leer" : plan.lost.length ? "Es fehlt: " + plan.lost.join(", ") + "." : plan.changed ? "Bereit" : "Angelegt" }
})
// slots: the pouches · options: everything that belongs on the belt and is available. at: pouches it is in
export function beltView(state) {
    const belt = state.hero.belt, uses = supply(state)
    return {
        slots: belt.map((one, i) => one ? { at: i, id: one.id, name: use(one.id).name, text: use(one.id).text, n: one.n, max: use(one.id).stack, more: uses[one.id] || 0, empty: one.n === 0 } : { at: i, id: null, name: "Leeres Fach", text: "", n: 0, max: 0, more: 0, empty: true }),
        options: USES.filter(one => one.stack > 0 && (uses[one.id] || belt.some(each => each && each.id === one.id))).map(one => ({ id: one.id, name: one.name, text: one.text, ap: one.ap, have: uses[one.id] || 0, max: one.stack, at: belt.map((each, i) => each && each.id === one.id ? i : -1).filter(i => i >= 0) }))
    }
}

// ---- Check of saved templates and loadouts: "" or what is wrong

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
export function checkLoadouts(list) {
    if (!Array.isArray(list) || list.length !== SAVED_SETS) return "Ausrüstungssätze fehlen"
    return list.every(one => one === null || (isMap(one) && typeof one.name === "string" && isMap(one.uids))) ? "" : "Ausrüstungssatz unbrauchbar"
}