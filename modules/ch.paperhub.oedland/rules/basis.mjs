// Post 9: upgrade facilities, rest, research, the delivery of a day and everything the base page shows.
//
// For other areas of the code:
//   dailyYield(d, out, steps)   at the end of every expedition, while d.trip is still set (or steps: pass the stages covered).
//                               Changes hero, goods, base. Does not advance the day, the expedition does that. Whoever was hardly gone gets nothing, whoever turns back early gets their share of the way.
//   Small queries without this file: data/basis.mjs (stageOf, perk, baseBonus, storeSize, newBase)
import { chance, comma, isWhole, plural, round1, thousands } from "./kern.mjs"
import {
    DAILY, DAY_STEPS, FUSE_N, HOME_HEAL, HOME_RAD, LAB_CHEAP, LAB_COST, LAB_FAST, LAB_MIND, MED_AT, MOD_CRAFT_Q, MOD_FUSE_Q, POWER, RELEARN_AT, REFINE_AT, REROLL_AT, REST_COST, REST_HEAL,
    REST_RAD, ROOM_COST, ROOM_MAX, SHOP_SALVAGE, SMITH_LEVEL, SMITH_RARITY, SMITH_REPAIR, STATION_PRICE, STATION_PURSE, STATION_STOCK, TOOL_AT, TRADER_RATE
} from "./balance/basis.mjs"
import { REP_RANKS } from "./balance/auftrag.mjs"
import { STASH_SLOTS } from "./balance/held.mjs"
import { MATS, mat, matWord, use } from "./data/ausruestung.mjs"
import { ammoOf } from "./data/waffen.mjs"
import { QUALITIES } from "./data/module.mjs"
import { RARITIES } from "./data/besonderes.mjs"
import { ROOMS, dayYield, drawOf, isDone, perk, powerMade, powerUsed, room, stageOf, storeSize } from "./data/basis.mjs"
import { BRANCHES, PROJECTS, effectLines, project } from "./data/forschung.mjs"
import { plan } from "./data/plaene.mjs"
import { TRADERS } from "./data/haendler.mjs"
import { durMaxOf } from "./gegenstand.mjs"
import { fitLife, heroStats, hpMaxOf } from "./held.mjs"
import { clutterOf, coins, costView, fuseHint, give, isAmounts, learnPlan, pay, repairView, shortOf, wornRepair } from "./handwerk.mjs"
import { tradersView } from "./handel.mjs"

export { learnPlan }

const busy = d => d.battle ? "Mitten im Kampf ist dafür keine Zeit." : d.trip ? "Das geht nur in der Basis." : ""
const listed = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]
const FACTIONS = { gilde: "Kettengilde", ziegel: "Ziegelbund", lampe: "Lampenorden", wacht: "Graue Wacht" }
const FACTION_AT = { gilde: "bei der Kettengilde", ziegel: "beim Ziegelbund", lampe: "beim Lampenorden", wacht: "bei der Grauen Wacht" }

// ---- What a level brings. Same ids at every level, so before and after follow by themselves

const yes = on => on ? "ja" : "nein"
const upTo = names => names.length ? names.join(", ") : "nichts"
const cheaper = n => n ? n + " % günstiger" : "üblicher Preis"
const made = (table, stage) => upTo(Object.keys(table).filter(id => table[id] <= stage).map(id => use(id).name))
const FACTS = {
    werkstatt: s => [
        ["craft", "Module herstellen", MOD_CRAFT_Q[s] ? "bis «" + QUALITIES[MOD_CRAFT_Q[s] - 1] + "»" : "noch nicht"], ["fuse", FUSE_N + " gleiche Module verbinden", MOD_FUSE_Q[s] ? "bis «" + QUALITIES[MOD_FUSE_Q[s] - 1] + "»" : "noch nicht"],
        ["tools", "Geräte herstellen", made(TOOL_AT, s)], ["salvage", "Rohstoffe beim Zerlegen", SHOP_SALVAGE[s] ? "+" + SHOP_SALVAGE[s] + " %" : "normal"]
    ],
    schmiede: s => [
        ["repair", "Reparieren", s ? cheaper(SMITH_REPAIR[s]) : "nein"], ["craft", "Waffen und Kleidung herstellen", SMITH_RARITY[s] < 0 ? "nein" : "bis " + RARITIES[SMITH_RARITY[s]].name], ["level", "Stücke heben und herstellen", s ? SMITH_LEVEL[s] >= 90 ? "ohne Grenze" : "bis Stufe " + SMITH_LEVEL[s] : "nein"],
        ["reroll", "Zusatz neu würfeln", yes(s >= REROLL_AT)], ["refine", "Seltenheit heben", yes(s >= REFINE_AT)]
    ],
    lager: s => [["store", "Plätze", String(STASH_SLOTS[s])]],
    kranken: s => [
        ["home", "Heilung nach jeder Rückkehr", HOME_HEAL[s] + " %"], ["rest", "Heilung beim Ausruhen", REST_HEAL[s] + " %"], ["med", "Arznei herstellen", made(MED_AT, s)], ["relearn", "Umlernen", yes(s >= RELEARN_AT)], ["kit", use("tasche").name + " je Tag", String(DAILY.kranken.uses.tasche[s])]
    ],
    handel: s => [
        ["stand", "Immer da", listed(TRADERS.filter(one => TRADER_RATE[one.id].station <= s).map(one => one.name))], ["price", "Preise", STATION_PRICE[s] ? STATION_PRICE[s] + " % besser" : "üblich"], ["stock", "Zusätzliche Ware je Händler", String(STATION_STOCK[s])],
        ["purse", "Kassen", STATION_PURSE[s] ? "+" + STATION_PURSE[s] + " %" : "üblich"], ["rent", "Standgeld je Tag", DAILY.handel.money[s] + " Marken"]
    ],
    forschung: s => [["row", "Projekte", s ? "bis Reihe " + s : "keine"], ["cost", "Kosten der Projekte", s ? cheaper(LAB_CHEAP[s]) : "–"], ["days", "Dauer der Projekte", LAB_FAST[s] ? plural(LAB_FAST[s], "Tag", "Tage") + " kürzer" : "üblich"]],
    wasser: s => [["ration", "Eintopf je Tag", String(DAILY.wasser.uses.ration[s])], ["jod", "Jodtropfen je Tag", String(DAILY.wasser.uses.jod[s])], ["rad", "Strahlung nach der Rückkehr", "−" + HOME_RAD[s]]],
    generator: s => [["power", "Strom", POWER[s] ? "für " + plural(POWER[s], "Ausbaustufe", "Ausbaustufen") : "keiner"], ["cell", "Energiezellen je Tag", String(DAILY.generator.ammo.zelle[s])]],
    gewaechs: s => [["stoff", "Stoff je Tag", String(DAILY.gewaechs.mats.stoff[s])], ["chemie", "Chemie je Tag", String(DAILY.gewaechs.mats.chemie[s])], ["salbe", "Moossalbe je Tag", String(DAILY.gewaechs.uses.salbe[s])]]
}
export const factsOf = (id, stage) => FACTS[id](stage).map(one => ({ id: one[0], name: one[1], text: one[2] }))
const changesOf = (id, stage) => { const old = factsOf(id, stage); return factsOf(id, stage + 1).map((one, i) => ({ id: one.id, name: one.name, before: old[i].text, after: one.text })).filter(one => one.before !== one.after) }

// ---- Upgrade

const rulesOf = state => heroStats(state, { weapons: false }).rules
// Cost of the next level. "Handshake" (rule bauherr) only lowers the marks
export function upgradeCost(state, id, rules) {
    const next = ROOM_COST[id][stageOf(state.base, id)], less = (rules || rulesOf(state)).bauherr
    return next ? { money: Math.ceil(next.money * (1 - (less ? less.less : 0) / 100)), mats: next.mats } : null
}
const rankName = at => { let name = ""; for (const one of REP_RANKS) if (at >= one.at) name = one.name; return name }
// requirements besides the cost: [{ id, text, ok }]
function needsOf(state, id) {
    const stage = stageOf(state.base, id), next = ROOM_COST[id][stage], out = []
    if (!next) return out
    if (next.level > 1) out.push({ id: "level", text: "Heldenstufe " + next.level, ok: state.hero.level >= next.level })
    if (next.rep) {
        const all = Object.keys(FACTIONS), any = next.rep[1].length === all.length
        out.push({ id: "rep", text: "«" + rankName(next.rep[0]) + "» " + (any ? "bei einer der vier Fraktionen" : next.rep[1].map(one => FACTION_AT[one]).join(" oder ")), ok: next.rep[1].some(one => (state.quests.rep[one] || 0) >= next.rep[0]) })
    }
    const more = drawOf(id, stage + 1) - drawOf(id, stage)
    if (more > 0) { const free = powerMade(state.base) - powerUsed(state.base); out.push({ id: "power", text: "1 Strom (frei: " + Math.max(0, free) + ")", ok: free >= more }) }
    return out
}
const REFUSED = { level: one => "Dafür brauchst du " + one.text + ".", rep: one => "Es fehlt " + one.text + ".", power: () => "Es fehlt Strom. Bau zuerst den Generator aus." }
function upgradeBlocked(state, id, rules) {
    if (!room(id)) return "Diesen Raum gibt es nicht."
    if (stageOf(state.base, id) >= ROOM_MAX) return room(id).name + ": Hier ist alles ausgebaut."
    for (const one of needsOf(state, id)) if (!one.ok) return REFUSED[one.id](one)
    return shortOf(state.goods, upgradeCost(state, id, rules))
}

// ---- Research

export function projectCost(base, one) {
    const part = 1 - LAB_CHEAP[stageOf(base, "forschung")] / 100, mats = {}
    for (const id of Object.keys(one.mats)) mats[id] = Math.max(1, Math.round(one.mats[id] * part))
    return { money: Math.ceil(LAB_COST[one.row - 1].money * part), mats }
}
export const projectDays = (state, one) => Math.max(1, LAB_COST[one.row - 1].days - LAB_FAST[stageOf(state.base, "forschung")] - LAB_MIND.filter(at => state.hero.attrs.in >= at).length)
function projectBlocked(state, one) {
    const base = state.base
    if (!one) return "Dieses Projekt gibt es nicht."
    if (isDone(base, one.id)) return "«" + one.name + "» ist abgeschlossen."
    if (base.research.active) return base.research.active.id === one.id ? "Daran wird gerade gearbeitet." : "Zuerst muss «" + project(base.research.active.id).name + "» fertig werden."
    if (stageOf(base, "forschung") < one.row) return room("forschung").name + ", Ausbau " + one.row + " nötig."
    const missing = one.need.filter(id => !isDone(base, id)).map(id => "«" + project(id).name + "»")
    return missing.length ? "Voraussetzung: " + listed(missing) + "." : shortOf(state.goods, projectCost(base, one))
}
function finish(d, id, out) {
    const one = project(id), before = hpMaxOf(d)
    d.base.research.done.push(id)
    d.base.research.active = null
    fitLife(d, before)
    out.push({ kind: "forschung", id, text: "«" + one.name + "» ist erforscht. " + effectLines(one).join(". ") + "." })
    for (const each of one.plans) learnPlan(d, each, out)
}

// ---- A day passes

const partText = day => [].concat(
    day.money ? [coins(day.money)] : [], MATS.filter(one => day.mats[one.id]).map(one => day.mats[one.id] + " " + matWord(one.id, day.mats[one.id])),
    Object.keys(day.ammo).map(id => day.ammo[id] + " " + ammoOf(id).name), Object.keys(day.uses).map(id => day.uses[id] + " × " + use(id).name))
// Part of the delivery according to the way: everything from the destination, half after half the way. Stew is rounded up so that nobody goes hungry
function partYield(day, part) {
    const out = { money: Math.round(day.money * part), mats: {}, ammo: {}, uses: {} }
    for (const key of ["mats", "ammo", "uses"]) for (const id of Object.keys(day[key])) { const n = id === "ration" ? Math.ceil(day[key][id] * part - 1e-9) : Math.round(day[key][id] * part); if (n > 0) out[key][id] = n }
    return out
}
export function dailyYield(d, out, steps) {
    const went = steps === undefined || steps === null ? (d.trip && typeof d.trip.steps === "number" ? d.trip.steps : DAY_STEPS) : steps, base = d.base, hero = d.hero
    if (went < DAY_STEPS) {
        base.yield = { day: d.day, short: true, money: 0, mats: {}, ammo: {}, uses: {}, hp: 0, rad: 0 }
        out.push({ kind: "lieferung", short: true, text: "Du warst kaum weg. In der Basis hat noch niemand den Topf vom Herd genommen." })
        return
    }
    const part = d.trip && Array.isArray(d.trip.layers) && d.trip.layers.length ? Math.min(1, went / d.trip.layers.length) : 1, day = part < 1 ? partYield(dayYield(base), part) : dayYield(base), goods = d.goods
    goods.money += day.money
    for (const id of Object.keys(day.mats)) give(goods.mats, id, day.mats[id])
    for (const id of Object.keys(day.ammo)) give(goods.ammo, id, day.ammo[id])
    for (const id of Object.keys(day.uses)) give(goods.uses, id, day.uses[id])
    const running = base.research.active, night = rulesOf(d).nachtschicht
    if (running) {
        const twice = night ? chance(d, night.chance) : false
        running.left -= twice ? 2 : 1
        if (running.left <= 0) finish(d, running.id, out)
        else out.push({ kind: "forschungstag", id: running.id, left: running.left, text: "«" + project(running.id).name + "»: noch " + plural(running.left, "Tag", "Tage") + "." })
    }
    // radiation first: it raises the maximum, and healing should be able to reach it
    const rad = Math.min(hero.rad, homeRad(base))
    hero.rad = round1(hero.rad - rad)
    const max = hpMaxOf(d), hp = Math.max(0, Math.min(max - hero.hp, Math.round(max * homeHeal(base) / 100)))
    hero.hp += hp
    base.yield = { day: d.day, short: false, part: part < 1, money: day.money, mats: day.mats, ammo: day.ammo, uses: day.uses, hp, rad }
    const parts = partText(day)
    out.push({ kind: "lieferung", short: false, money: day.money, mats: day.mats, ammo: day.ammo, uses: day.uses, hp, rad, text: (parts.length ? (part < 1 ? "Du bist früh zurück, in der Basis wartet erst: " : "In der Basis wartet: ") + listed(parts) + "." : "In der Basis hat niemand etwas dazugelegt.") + (hp ? " Du heilst " + thousands(hp) + " Lebenspunkte." : "") + (rad ? " " + comma(rad) + " Strahlung vergeht." : "") })
}
function homeHeal(base) { return Math.min(100, HOME_HEAL[stageOf(base, "kranken")] + perk(base, "heal")) }
function homeRad(base) { return HOME_RAD[stageOf(base, "wasser")] + perk(base, "rad") }

// ---- Resting

const restCost = base => Math.max(1, REST_COST - perk(base, "rest"))
const restRad = rules => REST_RAD + (rules.bettruhe ? rules.bettruhe.rad : 0)
export function restView(state, stats) {
    const s = stats || heroStats(state, { weapons: false }), cost = restCost(state.base), rad = Math.min(state.hero.rad, restRad(s.rules))
    const max = rad ? hpMaxOf(Object.assign({}, state, { hero: Object.assign({}, state.hero, { rad: round1(state.hero.rad - rad) }) })) : s.hpMax, hp = Math.min(Math.max(0, max - state.hero.hp), Math.round(max * REST_HEAL[stageOf(state.base, "kranken")] / 100)), have = state.goods.uses.ration || 0
    const reason = busy(state) || (!hp && !rad ? "Du bist wach, satt und ganz. Mehr Ruhe bringt nichts." : have < cost ? "Ausruhen kostet " + plural(cost, "Eintopfdose", "Eintopfdosen") + ", du hast " + have + "." : "")
    return { cost, have, hp, rad, can: !reason, reason, text: hp || rad ? listed([].concat(hp ? ["+" + thousands(hp) + " Lebenspunkte"] : [], rad ? ["−" + comma(rad) + " Strahlung"] : [])) : "Nichts zu tun", action: { type: "basis.ruhen" } }
}

// ---- Actions

const act = (parts, run) => ({ parts, run(d, action, out) { return busy(d) || run(d, action, out) } })
export const ACTIONS = {
    "basis.ausbauen": act(["base", "goods"], (d, action, out) => {
        const id = action.room, refused = upgradeBlocked(d, id)
        if (refused) return refused
        pay(d.goods, upgradeCost(d, id))
        d.base.rooms[id] = stageOf(d.base, id) + 1
        out.push({ kind: "ausbau", room: id, level: d.base.rooms[id], text: room(id).name + ", Ausbau " + d.base.rooms[id] + ". " + room(id).stages[d.base.rooms[id] - 1] })
    }),
    "basis.ruhen": act(["hero", "goods"], (d, action, out) => {
        const rest = restView(d)
        if (!rest.can) return rest.reason
        d.goods.uses.ration -= rest.cost
        if (!d.goods.uses.ration) delete d.goods.uses.ration
        d.hero.hp += rest.hp
        d.hero.rad = round1(d.hero.rad - rest.rad)
        out.push({ kind: "ausgeruht", hp: rest.hp, rad: rest.rad, text: "Acht Stunden, kein Traum. " + rest.text + "." })
    }),
    "basis.forschen": act(["base", "goods"], (d, action, out) => {
        const one = project(action.id), refused = projectBlocked(d, one)
        if (refused) return refused
        const left = projectDays(d, one)
        pay(d.goods, projectCost(d.base, one))
        d.base.research.active = { id: one.id, left }
        out.push({ kind: "forschungsbeginn", id: one.id, left, text: "«" + one.name + "» beginnt. Fertig nach " + plural(left, "Expedition", "Expeditionen") + "." })
    })
}

// ---- Check of the saved section: "" or what is wrong. Never throws.

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
const isList = (list, find) => Array.isArray(list) && list.every((id, i) => typeof id === "string" && find(id) && list.indexOf(id) === i)
const isShare = value => typeof value === "number" && value >= 0 && value < 1e6
export function checkBase(base) {
    if (!isMap(base)) return "Basis fehlt"
    if (!isMap(base.rooms) || !ROOMS.every(one => isWhole(base.rooms[one.id], 0, ROOM_MAX)) || !Object.keys(base.rooms).every(room)) return "Einrichtungen unlesbar"
    const lab = base.research
    if (!isMap(lab) || !isList(lab.done, project)) return "Forschung unlesbar"
    if (lab.active !== null && !(isMap(lab.active) && project(lab.active.id) && lab.done.indexOf(lab.active.id) < 0 && isWhole(lab.active.left, 1, 99))) return "Laufende Forschung unlesbar"
    if (!isList(base.known, plan)) return "Baupläne unlesbar"
    const last = base.yield
    return last === null || (isMap(last) && isWhole(last.day, 0, 1e6) && isShare(last.money) && isAmounts(last.mats, mat) && isAmounts(last.ammo, ammoOf) && isAmounts(last.uses, use) && isShare(last.hp) && isShare(last.rad)) ? "" : "Lieferung unlesbar"
}

// ---- Views

// Cutaway view: one image per level, the empty room belongs to the background. Room page: large version, also of the empty room
const artOf = (id, stage) => stage > 0 ? "basis/" + id + "-" + stage + ".png" : ""
const largeOf = (id, stage) => "basis/gross/" + id + "-" + stage + ".png"
function upgradeView(state, id, rules) {
    const stage = stageOf(state.base, id)
    if (stage >= ROOM_MAX) return null
    const reason = busy(state) || upgradeBlocked(state, id, rules), needs = needsOf(state, id), cost = upgradeCost(state, id, rules)
    return { to: stage + 1, title: stage ? "Ausbau " + (stage + 1) + " von " + ROOM_MAX : "Einrichten", changes: changesOf(id, stage), needs, cost: costView(state.goods, cost), can: !reason, reason, large: largeOf(id, stage + 1), action: { type: "basis.ausbauen", room: id } }
}
// A facility with state, upgrade and its tasks. duties: { id, name, n, text } leads the interface to the lists from handwerk.mjs and handel.mjs
export function roomView(state, id) {
    const one = room(id)
    if (!one) return null
    const stage = stageOf(state.base, id), s = heroStats(state), rules = s.rules, day = dayParts(state.base, id), out = {
        id, name: one.name, short: one.short, stage, max: ROOM_MAX, stageText: stage ? "Ausbau " + stage + " von " + ROOM_MAX : "Noch nicht eingerichtet", text: stage ? one.stages[stage - 1] : one.empty, past: stage ? [one.empty].concat(one.stages.slice(0, stage - 1)) : [], large: largeOf(id, stage), facts: stage ? factsOf(id, stage) : [], extra: extraOf(state, id),
        power: { draw: drawOf(id, stage), text: drawOf(id, stage) ? "Belegt " + drawOf(id, stage) + " Strom" : "" }, day, upgrade: upgradeView(state, id, rules), duties: []
    }
    if (id === "werkstatt") { const fuse = fuseHint(state), rags = clutterOf(state, s); out.duties = [{ id: "herstellen", name: "Module und Geräte herstellen", n: 0, text: "" }, { id: "verbinden", name: "Module verbinden", n: fuse.n, text: fuse.n ? plural(fuse.n, "Gruppe bereit", "Gruppen bereit") : "" }, { id: "zerlegen", name: "Zerlegen", n: rags.length, text: rags.length ? plural(rags.length, "Stück", "Stücke") + " kannst du entbehren" : "" }] }
    if (id === "schmiede" && stage) { const fix = wornRepair(state, s); out.duties = [{ id: "reparieren", name: "Reparieren", n: fix.n, text: fix.n ? "Getragenes: " + coins(fix.money) : "Alles in Ordnung" }, { id: "schmieden", name: "Waffen und Kleidung herstellen", n: 0, text: "" }, { id: "heben", name: "Stücke verbessern", n: 0, text: "" }] }
    if (id === "lager") out.duties = [{ id: "ausmisten", name: "Ausmisten", n: clutterOf(state, s).length, text: state.stash.items.length + " von " + storeSize(state.base) + " Plätzen belegt" }]
    if (id === "kranken") { const rest = restView(state, s); out.duties = [{ id: "ruhen", name: "Ausruhen", n: rest.can ? 1 : 0, text: rest.can ? rest.text : rest.reason }].concat(stage ? [{ id: "arznei", name: "Arznei herstellen", n: 0, text: "" }] : [], stage >= RELEARN_AT ? [{ id: "umlernen", name: "Umlernen", n: 0, text: "" }] : []) }
    if (id === "handel") { const list = tradersView(state).filter(each => each.here); out.duties = list.map(each => ({ id: "haendler", trader: each.id, name: each.name, n: 0, text: each.note })) }
    if (id === "forschung" && stage) out.duties = [{ id: "projekte", name: "Projekte", n: 0, text: activeText(state) || "Nichts in Arbeit" }]
    return out
}
// additional things from research that are not in the levels
function extraOf(state, id) {
    const base = state.base, out = [], line = (key, text) => { const n = perk(base, key); if (n) out.push(text(n)) }
    if (id === "lager") line("store", n => "+" + n + " Plätze durch «" + project("v_regale").name + "»")
    if (id === "kranken") { line("heal", n => "+" + n + " % Heilung durch «" + project("l_naht").name + "»"); line("med", n => n + " % günstigere Arznei durch «" + project("l_apotheke").name + "»") }
    if (id === "wasser") line("rad", n => "−" + n + " Strahlung mehr durch «" + project("l_kohle").name + "»")
    if (id === "generator") line("power", n => "+" + n + " Strom durch «" + project("v_puffer").name + "»")
    if (id === "handel") { line("stock", n => "+" + n + " Ware je Händler durch «" + project("v_katalog").name + "»"); line("trade", n => n + " % bessere Preise durch «" + project("v_funk").name + "»") }
    if (id === "werkstatt") { line("salvage", n => "+" + n + " % Rohstoffe durch «" + project("f_sieb").name + "»"); line("mod", n => "Module " + n + " % günstiger durch «" + project("v_lupe").name + "»") }
    if (id === "schmiede") { line("repair", n => "Reparaturen " + n + " % günstiger durch «" + project("f_feilen").name + "»"); line("raise", n => "Heben " + n + " % günstiger durch «" + project("f_ofen").name + "»") }
    return out
}
function dayParts(base, id) {
    const only = { rooms: {}, research: { done: [], active: null } }
    only.rooms[id] = stageOf(base, id)
    return partText(dayYield(only))
}
function activeText(state) {
    const running = state.base.research.active
    return running ? "«" + project(running.id).name + "», noch " + plural(running.left, "Tag", "Tage") : ""
}
// research: state per project "fertig" | "laeuft" | "offen" | "teuer" | "zu"
export function researchView(state) {
    const base = state.base, stage = stageOf(base, "forschung"), running = base.research.active
    return {
        stage, active: running ? { id: running.id, name: project(running.id).name, left: running.left, text: "noch " + plural(running.left, "Tag", "Tage"), effects: effectLines(project(running.id)) } : null, done: base.research.done.length, total: PROJECTS.length,
        branches: BRANCHES.map(branch => ({
            id: branch.id, name: branch.name, text: branch.text, done: PROJECTS.filter(one => one.branch === branch.id && isDone(base, one.id)).length,
            projects: PROJECTS.filter(one => one.branch === branch.id).map(one => {
                const cost = projectCost(base, one), short = shortOf(state.goods, cost), reason = busy(state) || projectBlocked(state, one), ready = stage >= one.row && one.need.every(id => isDone(base, id))
                return {
                    id: one.id, name: one.name, row: one.row, text: one.text, effects: effectLines(one), need: one.need.map(id => ({ id, name: project(id).name, ok: isDone(base, id) })), days: projectDays(state, one), daysText: plural(projectDays(state, one), "Tag", "Tage"), cost: costView(state.goods, cost), can: !reason, reason,
                    state: isDone(base, one.id) ? "fertig" : running && running.id === one.id ? "laeuft" : !ready ? "zu" : short ? "teuer" : "offen", action: { type: "basis.forschen", id: one.id }
                }
            })
        }))
    }
}

// ---- What is worth doing next. Each entry: { id, kind, title, text, ready, share, go, action }
//   ready: possible immediately · share: 0–1, how much of it is already there · go: where the interface leads { page, room?, duty?, trader? } · action: direct action or null

// weight of the rooms: what brings the most early on comes first
const FIRST = ["schmiede", "wasser", "kranken", "werkstatt", "forschung", "handel", "generator", "gewaechs", "lager"]
function readiness(state, cost) {
    let have = Math.min(cost.money, state.goods.money), need = cost.money
    for (const id of Object.keys(cost.mats)) { have += Math.min(cost.mats[id], state.goods.mats[id] || 0) * mat(id).value; need += cost.mats[id] * mat(id).value }
    return need > 0 ? have / need : 1
}
const benefit = (id, stage) => { const list = changesOf(id, stage); return list.slice(0, 2).map(one => one.name + ": " + one.before + " → " + one.after).join(". ") + "." }
function roomGoals(state, rules) {
    const out = [], free = powerMade(state.base) - powerUsed(state.base)
    let starved = false
    for (const one of ROOMS) {
        const id = one.id, stage = stageOf(state.base, id)
        if (stage >= ROOM_MAX) continue
        const needs = needsOf(state, id), open = needs.every(need => need.ok), cost = upgradeCost(state, id, rules), share = readiness(state, cost), short = shortOf(state.goods, cost)
        if (needs.some(need => !need.ok && need.id === "power") && needs.every(need => need.ok || need.id === "power") && share > 0.6) starved = true
        if (!open) continue
        out.push({ id: "ausbau_" + id, kind: "ausbau", title: stage ? one.name + ", Ausbau " + (stage + 1) : one.name + " einrichten", text: short || benefit(id, stage), ready: !short, share, weight: (short ? share * 60 : 100) - FIRST.indexOf(id) * 2 - stage * 6, go: { page: "raum", room: id }, action: null })
    }
    if (starved && free <= 0) for (const goal of out) if (goal.id === "ausbau_generator") { goal.weight += 45; goal.text = "Andere Räume warten auf Strom. " + goal.text }
    return out
}
export function nextSteps(state, stats, seen) {
    const hero = state.hero, s = stats || heroStats(state), list = roomGoals(state, s.rules), base = state.base
    const add = (id, kind, title, text, weight, go, action) => list.push({ id, kind, title, text, ready: true, share: 1, weight, go, action: action || null })
    if (hero.talentPoints > 0) add("talent", "charakter", plural(hero.talentPoints, "Talentpunkt", "Talentpunkte") + " frei", "Such dir etwas aus, das du morgen besser kannst als heute.", 130, { page: "talente" })
    if (hero.attrPoints > 0) add("attribut", "charakter", plural(hero.attrPoints, "Attributpunkt", "Attributpunkte") + " frei", "Attribute wirken sofort und für immer.", 128, { page: "charakter" })
    // All weapons broken and no money to patch even one: from here only a short, careful route helps
    const guns = ["prim", "sek", "nah"].map(slot => hero.equip[slot]).filter(one => one)
    if (guns.length && guns.every(one => durMaxOf(one) > 0 && one.dur <= 0)) {
        const mend = repairView(state).worn.rows.filter(row => guns.some(one => one.id === row.id)).sort((a, b) => a.money - b.money || a.id - b.id)
        if (!mend.some(row => row.can)) add("waffen", "unterwegs", "Keine heile Waffe mehr", (stageOf(base, "schmiede") ? "Flicken kostet " + coins(mend[0].money) + ", du hast " + thousands(state.goods.money) + "." : "Ohne Schmiede hilft nur Flickzeug.") + " Such dir einen Fundort und kehr früh um.", 127, { page: "karte" })
    }
    const rest = restView(state, s)
    if (rest.can && hero.hp < s.hpMax * 0.7) add("ruhen", "ruhen", "Ausruhen", rest.text + " für " + plural(rest.cost, "Eintopfdose", "Eintopfdosen") + ".", 126, { page: "raum", room: "kranken", duty: "ruhen" }, rest.action)
    if (stageOf(base, "schmiede")) {
        const fix = wornRepair(state, s), worst = fix.worst
        if (worst && fix.can) add("reparieren", "reparieren", "Getragenes reparieren", (worst === 1 ? "Ein Stück ist" : worst + " Stücke sind") + " mehr als halb verschlissen. Alles zusammen " + coins(fix.money) + ".", 124, { page: "raum", room: "schmiede", duty: "reparieren" }, { type: "werk.reparieren", alles: true })
    }
    if (stageOf(base, "forschung") && !base.research.active) {
        const open = PROJECTS.filter(one => !projectBlocked(state, one)).sort((a, b) => a.row - b.row || PROJECTS.indexOf(a) - PROJECTS.indexOf(b))
        if (open.length) add("forschen", "forschung", "Forschung steht still", "Bereit: " + listed(open.slice(0, 3).map(one => "«" + one.name + "»")) + ".", 118, { page: "raum", room: "forschung", duty: "projekte" })
    }
    const fuse = fuseHint(state).best
    if (fuse) add("verbinden", "verbinden", "«" + fuse.title + "» verbinden", FUSE_N + " × " + fuse.quality + " ergibt " + fuse.to + ".", 84, { page: "raum", room: "werkstatt", duty: "verbinden" })
    const free = storeSize(base) - state.stash.items.length
    if (free < 10) { const rags = clutterOf(state, s).length; if (rags) add("ausmisten", "ausmisten", "Das Lager ist fast voll", plural(rags, "Stück", "Stücke") + " kannst du verkaufen oder zerlegen.", free < 4 ? 122 : 88, { page: "raum", room: "werkstatt", duty: "zerlegen" }) }
    const guest = (seen || tradersView(state)).filter(one => one.here && !one.always && one.open)[0]
    if (guest) add("gast_" + guest.id, "haendler", guest.name + " ist da", guest.note, 58, { page: "haendler", trader: guest.id })
    list.sort((a, b) => b.weight - a.weight || (a.id < b.id ? -1 : 1))
    return list.slice(0, 5).map(one => ({ id: one.id, kind: one.kind, title: one.title, text: one.text, ready: one.ready, share: Math.round(one.share * 100) / 100, go: one.go, action: one.action }))
}
// the whole base page
export function baseView(state) {
    const base = state.base, s = heroStats(state), rules = s.rules, traders = tradersView(state), up = powerMade(base), used = powerUsed(base), last = base.yield
    return {
        rooms: ROOMS.map(one => {
            const stage = stageOf(base, one.id), reason = upgradeBlocked(state, one.id, rules), needs = needsOf(state, one.id).every(need => need.ok)
            return { id: one.id, name: one.name, short: one.short, stage, max: ROOM_MAX, art: artOf(one.id, stage), state: stage >= ROOM_MAX ? "fertig" : !reason ? "bereit" : needs ? "sparen" : "gesperrt", reason, title: stage ? one.name + " " + stage : one.name + " (leer)" }
        }),
        power: { made: up, used, free: Math.max(0, up - used), text: up ? used + " von " + up + " Strom belegt" : "Kein Strom. Ausbau 3 braucht einen Generator." },
        research: { text: activeText(state), idle: stageOf(base, "forschung") > 0 && !base.research.active }, rest: restView(state, s),
        day: partText(dayYield(base)), last: last ? { day: last.day, text: last.short ? "Letztes Mal warst du zu kurz weg." : partText(last).join(", ") || "Nichts", hp: last.hp, rad: last.rad } : null,
        store: { used: state.stash.items.length, max: storeSize(base), text: state.stash.items.length + " von " + storeSize(base) + " Plätzen" },
        traders: traders.filter(one => one.known), next: nextSteps(state, s, traders)
    }
}
