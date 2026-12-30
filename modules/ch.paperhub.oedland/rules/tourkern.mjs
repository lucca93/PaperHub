// Math for expeditions: supplies, chances, costs, answers at the location, enemy groups, effects. tour.mjs executes, touransicht.mjs displays, both use the same functions.
//
//   trip = { region, stage, lv, level: level at departure, seed, special, mission, layers, at, from: previous location, phase, spot, items, goods, xp, steps, saved, log, outcome,
//            belt: [type|null] emptied belt pouches, opened: sentence in case a boss has opened the next level
//            own: ids of the equipment brought along, seen: [events], fights: fights started, calm, alarm: this many fights with one enemy fewer or more, end: summary|null }
//   In addition, nodes of the route map: done: completed · hold: location where enemies are still standing because you fled
//   spot = { kind, title, scene, text, open: still open, result: null|{ text, good, lines, note }, loot: null|loot, fight: null|fight, puzzle, event, cache, wares, tried: [ids], then: null|spot (what comes afterwards at the same location) }
//   fight = { enemies: [{ id, lv, elite }], ambush: null|"held"|"gegner", goal: null|{ kind, rounds }, drop: key from LOOT, win: effect|null, locked: only fighting from now on, cls: { position: weapon class } }
import { chance, clamp, pick, plural, round1, thousands, weighted, whole } from "./kern.mjs"
import { ATTRIBUTES } from "./werte.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { GROUP } from "./balance/kampf.mjs"
import { REST_COST } from "./balance/basis.mjs"
import { XP_PER_FIGHT } from "./balance/held.mjs"
import { REP_RANKS } from "./balance/auftrag.mjs"
import { AMBUSH, CAMP, EVENT, EVENT_WEIGHT, FOES_N, FOOD, GOAL_AGAIN, HIDEOUT, LURK, PEDLAR, PUZZLE, PUZZLE_KINDS, SEARCH, SNEAK, STAGE_MAX, START_HP, TEST } from "./balance/tour.mjs"
import { EQUIP, matWord, use } from "./data/ausruestung.mjs"
import { ammoOf, weapon } from "./data/waffen.mjs"
import { origin } from "./data/herkunft.mjs"
import { faction } from "./data/fraktionen.mjs"
import { foe } from "./data/gegner.mjs"
import { region } from "./data/gebiete.mjs"
import { NEED_FLAG, RESCUE } from "./data/wegtexte.mjs"
import { EVENTS, event } from "./data/ereignisse.mjs"
import { rollPlan } from "./data/plaene.mjs"
import { durMaxOf, itemName, valueOf } from "./gegenstand.mjs"
import { fitLife, gainXp, heroStats, hpMaxOf } from "./held.mjs"
import { capacity, fillBelt } from "./inventar.mjs"
import { enemyGroup } from "./kampf.mjs"
import { addRep, repOf } from "./missionen.mjs"
import { collect, lootAmmo, lootItem, lootMats, lootNote, lootUse, matsUnit, moneyUnit, noLoot } from "./beute.mjs"
import { isZone, laws, poolOf, senseOf, zoneFacts } from "./wegkarte.mjs"

export const flagOf = (state, id) => state.world.flags[id] === undefined ? 0 : state.world.flags[id]
export const statsFor = state => heroStats(state, { weapons: false })
export const lawsOf = state => laws(state, state.trip.region, state.trip.stage, state.trip.special)
// Level of enemies and finds: under Evening light both are one level higher
export const lootLevel = (state, law) => clamp(state.trip.lv + law.lv, 1, LV_MAX)
export const listed = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " und " + list[list.length - 1]
const attrName = id => ATTRIBUTES.filter(one => one.id === id)[0].name
const signed = n => (n < 0 ? "−" : "+") + Math.abs(n)

// ---- Supplies. Tokens, ammunition, materials and stew count from your entire possessions, consumables only what is on the belt and in the backpack. Payment comes from the backpack first.

const inBag = (state, part, id) => state.trip ? state.trip.goods[part][id] || 0 : 0
export const moneyOf = state => state.goods.money + (state.trip ? state.trip.goods.money : 0)
export const rationsOf = state => (state.goods.uses.ration || 0) + inBag(state, "uses", "ration")
export const matOf = (state, id) => (state.goods.mats[id] || 0) + inBag(state, "mats", id)
export const ammoLeft = (state, id) => (state.goods.ammo[id] || 0) + inBag(state, "ammo", id)
const beltOf = (state, id) => { let n = 0; for (const one of state.hero.belt) if (one && one.id === id) n += one.n; return n }
export const useOf = (state, id) => id === "ration" ? rationsOf(state) : inBag(state, "uses", id) + beltOf(state, id)
function takeFrom(table, id, n) {
    const got = Math.min(n, table[id] || 0)
    if (got > 0) { table[id] -= got; if (!table[id]) delete table[id] }
    return n - got
}
export function payMoney(d, n) { const first = Math.min(n, d.trip.goods.money); d.trip.goods.money -= first; d.goods.money -= n - first }
function payFrom(d, part, id, n) { const rest = takeFrom(d.trip.goods[part], id, n); if (rest > 0) takeFrom(d.goods[part], id, rest) }
export const payMat = (d, id, n) => payFrom(d, "mats", id, n)
export const payAmmo = (d, id, n) => payFrom(d, "ammo", id, n)
export const payRation = (d, n) => payFrom(d, "uses", "ration", n)
export function payUse(d, id, n) {
    if (id === "ration") { payRation(d, n); return }
    let rest = takeFrom(d.trip.goods.uses, id, n)
    const belt = d.hero.belt
    for (let i = 0; i < belt.length; i++) if (rest > 0 && belt[i] && belt[i].id === id) { const got = Math.min(rest, belt[i].n); belt[i].n -= got; rest -= got; if (!belt[i].n) { belt[i] = null; d.trip.belt[i] = id } }
}
// Fills the belt. marks: types that were in emptied pouches. They come back as soon as there are some again
export function refill(d, marks) {
    const belt = d.hero.belt, uses = d.trip ? d.trip.goods.uses : d.goods.uses
    for (let i = 0; i < marks.length; i++) if (marks[i]) { if (!belt[i] && uses[marks[i]] > 0 && !belt.some(one => one && one.id === marks[i])) belt[i] = { id: marks[i], n: 0 }; if (belt[i]) marks[i] = null }
    fillBelt(d)
    for (let i = 0; i < belt.length; i++) if (belt[i] && belt[i].n < 1) { if (marks.length) marks[i] = belt[i].id; belt[i] = null }
}

// ---- Life, radiation, equipment. On the road nobody dies outside of a fight, so at least one hit point always remains.
// Adding up all of the character's values is the most expensive part of every action. Whoever already has them passes them on as max or s.

export function hurt(d, share, max) {
    const n = Math.max(1, Math.round((max || hpMaxOf(d)) * share)), before = d.hero.hp
    d.hero.hp = Math.max(1, before - n)
    return before - d.hero.hp
}
// share: share of the hit points. boost: healing from values counts too
export function heal(d, share, boost, stats) {
    const s = stats || statsFor(d), before = d.hero.hp
    d.hero.hp = Math.max(before, Math.min(s.hpMax, before + Math.round(s.hpMax * share * (boost ? 1 + (s.all.heil || 0) / 100 : 1))))
    return d.hero.hp - before
}
export function radiate(d, n, stats) {
    const s = stats || statsFor(d), before = d.hero.rad
    d.hero.rad = clamp(round1(before + (n > 0 ? n * (1 - (s.res.strahl || 0) / 100) : n)), 0, 100)
    if (d.hero.rad !== before) fitLife(d, s.hpMax)
    return round1(d.hero.rad - before)
}
export function mendWorn(d, points) {
    let n = 0
    for (const slot of EQUIP) { const item = d.hero.equip[slot]; if (!item) continue; const top = durMaxOf(item), next = Math.min(top, item.dur + points); if (next > item.dur) { item.dur = Math.round(next * 100) / 100; n++ } }
    return n
}

// ---- Chances. All return { chance, why } with a sentence on where the number comes from.

const odds = (value, lo, hi, parts) => ({ chance: Math.round(clamp(value, lo, hi)), why: listed(parts.filter(one => one)) + "." })
const attrPart = (state, id, per) => { const n = Math.round((state.hero.attrs[id] - 4) * per); return n ? attrName(id) + " " + state.hero.attrs[id] + ": " + signed(n) + " %" : "" }
const statPart = (name, value) => Math.round(value) ? name + ": " + signed(Math.round(value)) + " %" : ""
export function testOdds(state, s, test) {
    const lv = state.trip.lv, stat = test.stat ? (s.all[test.stat] || 0) * TEST.stat : 0, hard = Math.min(TEST.most, TEST.perLevel * (lv - 1))
    return odds(test.base + (state.hero.attrs[test.attr] - 4) * TEST.perPoint + stat - hard, TEST.lo, TEST.hi, ["Grundchance " + test.base + " %", attrPart(state, test.attr, TEST.perPoint), test.stat === "schleich" ? statPart("Heimlichkeit", stat) : "", hard >= 1 ? "Gebietsstufe " + lv + ": −" + Math.round(hard) + " %" : ""])
}
export function sneakOdds(state, s, n) {
    const hidden = (s.all.schleich || 0) * SNEAK.stat, more = SNEAK.perFoe * (n - 1)
    return odds(SNEAK.base + (state.hero.attrs.be - 4) * SNEAK.attr + hidden + more, SNEAK.lo, SNEAK.hi, ["Grundchance " + SNEAK.base + " %", attrPart(state, "be", SNEAK.attr), statPart("Heimlichkeit", hidden), more ? plural(n, "Gegner", "Gegner") + ": −" + -more + " %" : ""])
}
export const lurkOdds = state => odds(LURK.base + (state.hero.attrs.wa - 4) * LURK.attr, LURK.lo, LURK.hi, ["Grundchance " + LURK.base + " %", attrPart(state, "wa", LURK.attr)])
const handOdds = (state, attr, base, per) => odds(base + (state.hero.attrs[attr] - 4) * per, TEST.lo, TEST.hi, ["Grundchance " + base + " %", attrPart(state, attr, per)])
export const openOdds = (state, attr) => handOdds(state, attr, attr === "te" ? HIDEOUT.base : HIDEOUT.force, HIDEOUT.attr)
// The caretaker's bunch of keys opens every hideout without a test
export const hasKeys = s => s.fx.indexOf("schluessel") >= 0
export const forceOdds = state => handOdds(state, "st", PUZZLE.force.base, PUZZLE.force.attr)
// Risk of a thorough search: here the number is the chance that it goes wrong
export const searchRisk = (state, law) => clamp(Math.round(SEARCH.deep.risk - (state.hero.attrs.wa - 4) * SEARCH.deep.perAttr + law.search), 4, 90)
export function ambushOdds(state, s, law, enemies) {
    if (s.rules.wachsam) return 0
    const ash = enemies.some(one => foe(one.id).fam === "asche"), hum = ash ? flagOf(state, "summen") : 0
    return hum === 1 ? 0 : clamp(Math.round(AMBUSH.base + law.ambush + (hum === -1 ? AMBUSH.hum : 0) - (s.all.schleich || 0) * AMBUSH.hidden - senseOf(state, s.all) * AMBUSH.perSense), 0, AMBUSH.most)
}

// ---- Departure and turning back

// "" or why nobody can depart right now. Applies to every destination
export function leaveReason(state, stats) {
    if (state.battle || state.trip) return "Du bist schon unterwegs."
    const s = stats || statsFor(state)
    if (state.hero.hp <= 0) return "Dieses Leben ist zu Ende."
    // Without stew for a rest you may still go: no day passes at home, otherwise you could never get out of here again
    if (state.hero.hp < Math.floor(s.hpMax * START_HP) - 1 && rationsOf(state) >= REST_COST) return "So lässt dich niemand durch das Tor. Ruh dich zuerst aus."
    return s.burden === "zuviel" ? "Du trägst " + String(round1(s.weight - s.carry)).replace(".", ",") + " kg zu viel. Leg zuerst etwas ab." : ""
}
// Highest level that is open in this region, 0 = not at all
export const topStage = (state, id) => { const one = state.world.regions[id]; return !one || !one.open ? 0 : isZone(id) ? (state.world.zone || 0) + 1 : clamp(one.stage || 1, 1, STAGE_MAX) }
// "" or why you cannot turn back right now
export function backReason(state, bag) {
    if (!state.trip) return "Du bist nicht unterwegs."
    if (state.trip.phase === "kampf") return "Aus einem Kampf führt nur Fliehen."
    if (state.trip.phase === "ende") return "Die Expedition ist vorbei."
    const now = bag || capacity(state)
    return now.over ? now.note : ""
}

// ---- A leg

// What the next leg costs and brings, before you walk it
export function stepCost(state, law) {
    const more = law.foodEvery && (state.trip.steps + 1) % law.foodEvery === 0 ? law.foodMore : 0, need = FOOD.perStep + more, have = rationsOf(state)
    return { food: need, have, missing: Math.max(0, need - have), hungry: Math.max(0, need - have) * FOOD.hungry }
}
// Columns of the next layer that you can see and reach from here
export const canSee = (node, sense) => !node.hide || node.known || sense >= node.hide
export function nextOf(state, s) {
    const trip = state.trip, e = trip.at ? trip.at[0] + 1 : 0, row = trip.layers[e]
    if (!row) return []
    const sense = senseOf(state, s.all), open = trip.at ? trip.layers[trip.at[0]][trip.at[1]].next : row.map((_, i) => i)
    return open.filter(i => canSee(row[i], sense))
}
export const nodeOf = trip => trip.at ? trip.layers[trip.at[0]][trip.at[1]] : null
export const isLast = trip => !!trip.at && trip.at[0] === trip.layers.length - 1

// ---- Opponents

export const groundOf = state => state.trip.region === "grauzone" ? zoneFacts(state.seed, state.trip.stage).ground : region(state.trip.region).ground
// What an ongoing hunting contract in this region is looking for, you encounter more often
function preyPool(state, pool) {
    const wanted = {}
    if (state.quests) for (const quest of state.quests.active) if (quest.kind === "jagd" && quest.state === "laeuft" && quest.region === state.trip.region && quest.enemy) wanted[quest.enemy] = true
    return pool.map(one => wanted[one[0]] ? [one[0], one[1] * FOES_N.prey] : one)
}
// Ordinary group for a location. Uses up calm and alertness from events.
export function groupFor(d, law, elites) {
    const trip = d.trip, pool = preyPool(d, poolOf(d, trip.region, law.fam)), lv = clamp(trip.lv + law.lv, 1, LV_MAX), late = trip.at ? (trip.at[0] + 1) / trip.layers.length >= FOES_N.late : false
    const list = enemyGroup(d, { size: trip.fights === 0 ? "leicht" : late && chance(d, FOES_N.hard) ? "schwer" : "normal", lv, pool, elites })
    let more = law.foes + (law.whistle && trip.fights + 1 >= law.whistle ? 1 : 0) - (flagOf(d, "mast") === 3 && trip.fights === 0 ? 1 : 0)
    if (trip.alarm > 0) { trip.alarm--; more++ }
    if (trip.calm > 0 && list.length + more > 1) { trip.calm--; more-- }                // whoever comes alone cannot be missing: the calm holds until the next fight
    for (; more > 0 && list.length < FOES_N.most; more--) list.push({ id: weighted(d, pool, one => one[1] / foe(one[0]).threat)[0], lv, elite: null })
    for (; more < 0 && list.length > 1; more++) list.splice(list.length - 1, 1)
    return list
}
// Enemies of an event. What applies in every fight (Over-count, Old guard) applies here too
export function eventFoes(d, law, fight) {
    const trip = d.trip, all = poolOf(d, trip.region, law.fam), pool = fight.kinds ? fight.kinds.map(id => [id, 1]) : all, lv = clamp(trip.lv + law.lv + (fight.up || 0), 1, LV_MAX), out = []
    const elites = Math.max(fight.elite || 0, law.elite >= 100 ? 1 : 0)
    let threat = 0
    for (let i = 0; i < fight.n + law.foes; i++) {
        const one = fight.kinds && i < fight.kinds.length ? fight.kinds[i] : weighted(d, pool, each => each[1] / foe(each[0]).threat)[0]
        if (i > 1 && threat + foe(one).threat > GROUP.hard * (1 + GROUP.perLevel * (lv - 1))) break
        threat += foe(one).threat
        out.push({ id: one, lv: clamp(lv + whole(d, -1, 0), 1, LV_MAX), elite: i < elites ? true : null })
    }
    return out
}
export const makeFight = (enemies, more) => Object.assign({ enemies, ambush: null, goal: null, drop: "kampf", win: null, locked: false, cls: {} }, more)
// Family that has the say in a group
export function familyOf(enemies) {
    const sum = {}
    let best = foe(enemies[0].id).fam
    for (const one of enemies) { const who = foe(one.id); sum[who.fam] = (sum[who.fam] || 0) + who.threat; if (sum[who.fam] > (sum[best] || 0)) best = who.fam }
    return best
}

// ---- Events

const matches = (wanted, value) => Array.isArray(wanted) ? wanted.indexOf(value) >= 0 : wanted === value
function meets(state, s, when) {
    if (!when) return true
    if (when.flag) for (const id of Object.keys(when.flag)) if (!matches(when.flag[id], flagOf(state, id))) return false
    if (when.boss && !((state.world.regions[when.boss] || {}).boss > 0)) return false
    if (when.rad && state.hero.rad < when.rad) return false
    if (when.load && s.load < when.load) return false
    return !when.hurt || state.hero.hp < s.hpMax * when.hurt
}
export function eventsFor(state, s) {
    const trip = state.trip
    return EVENTS.filter(one => {
        const last = flagOf(state, "ev_" + one.id)
        return (!one.regions || one.regions.indexOf(trip.region) >= 0) && trip.lv >= one.from && trip.lv <= one.to && trip.seen.indexOf(one.id) < 0 && (!last || (!one.once && state.day - last >= one.gap)) && meets(state, s, one.when)
    })
}
export function drawEvent(d, s) {
    const list = eventsFor(d, s)
    const one = weighted(d, list, e => e.weight * (e.regions ? EVENT_WEIGHT.own : 1) * (e.when ? EVENT_WEIGHT.follow : 1) * (flagOf(d, "ev_" + e.id) ? EVENT_WEIGHT.seen : 1))
    return one ? one.id : null
}

// ---- Cost of an answer, in numbers and words

const ownAmmo = state => { for (const slot of [state.hero.active, "prim", "sek", "nah"]) { const item = state.hero.equip[slot], kind = item && item.k === "w" ? weapon(item.base).ammo : null; if (kind) return kind } return "kurz" }
export function costOf(state, s, cost) {
    const out = { money: 0, ration: 0, uses: {}, mats: {}, ammo: {}, hp: 0, lines: [], short: "" }, lv = state.trip.lv
    if (!cost) return out
    const need = (text, have, n, name) => { out.lines.push(text + " (du hast " + thousands(have) + ")"); if (have < n && !out.short) out.short = "Dir fehlt etwas: " + name + "." }
    if (cost.money) { out.money = Math.max(1, Math.round(moneyUnit(lv) * cost.money)); need(plural(out.money, "Marke", "Marken"), moneyOf(state), out.money, plural(out.money, "Marke", "Marken")) }
    if (cost.ration) { out.ration = cost.ration; need(plural(cost.ration, "Eintopfdose", "Eintopfdosen"), rationsOf(state), cost.ration, plural(cost.ration, "Eintopfdose", "Eintopfdosen")) }
    if (cost.use) for (const id of Object.keys(cost.use)) { out.uses[id] = cost.use[id]; need(cost.use[id] + " × " + use(id).name, useOf(state, id), cost.use[id], cost.use[id] + " × " + use(id).name + ", griffbereit am Gürtel oder im Rucksack") }
    if (cost.mats) for (const id of Object.keys(cost.mats)) { out.mats[id] = cost.mats[id]; need(cost.mats[id] + " " + matWord(id, cost.mats[id]), matOf(state, id), cost.mats[id], cost.mats[id] + " " + matWord(id, cost.mats[id])) }
    if (cost.ammo) { const id = ownAmmo(state), n = Math.max(1, Math.round(ammoOf(id).n * cost.ammo * EVENT.ammo)); out.ammo[id] = n; need(n + " " + ammoOf(id).name, ammoLeft(state, id), n, n + " " + ammoOf(id).name) }
    if (cost.hp) { out.hp = Math.max(1, Math.round(s.hpMax * cost.hp / 100)); out.lines.push(out.hp + " Lebenspunkte"); if (state.hero.hp <= out.hp && !out.short) out.short = "Dafür bist du zu schwach." }
    return out
}
export function pay(d, cost) {
    if (cost.money) payMoney(d, cost.money)
    if (cost.ration) payRation(d, cost.ration)
    for (const id of Object.keys(cost.uses)) payUse(d, id, cost.uses[id])
    for (const id of Object.keys(cost.mats)) payMat(d, id, cost.mats[id])
    for (const id of Object.keys(cost.ammo)) payAmmo(d, id, cost.ammo[id])
    if (cost.hp) d.hero.hp = Math.max(1, d.hero.hp - cost.hp)
}
// Requirement: "" or what is missing. says names it even when it is met
export function needOf(state, need) {
    if (!need) return { reason: "", says: "" }
    if (need.attr) { const has = state.hero.attrs[need.attr], text = attrName(need.attr) + " " + need.at; return { reason: has >= need.at ? "" : "Dafür brauchst du " + text + ", du hast " + has + ".", says: text } }
    if (need.origin) { const from = origin(need.origin); return { reason: state.hero.origin === need.origin ? "" : "Das kann nur, wer die Herkunft «" + from.name + "» hat.", says: from.name } }
    if (need.rep) { const one = faction(need.rep); let rank = REP_RANKS[0].name; for (const step of REP_RANKS) if (need.at >= step.at) rank = step.name; return { reason: repOf(state, need.rep) >= need.at ? "" : "Dafür müsste " + one.the + " dich kennen: Ansehen «" + rank + "».", says: one.name + ": «" + rank + "»" } }
    return { reason: flagOf(state, need.flag) > 0 ? "" : NEED_FLAG[need.flag] || "Dafür fehlt dir eine frühere Begegnung.", says: "Du erinnerst dich" }
}

// ---- Consequences in words, without giving away the punchline

function hintsOf(fx) {
    const out = [], say = (ok, text) => { if (ok && out.indexOf(text) < 0) out.push(text) }
    if (!fx) return out
    say(fx.fight, "ein Kampf")
    say(fx.item, fx.item && (fx.item.n || 1) > 1 ? "mehrere Fundstücke" : "ein Fundstück")
    say(fx.plan, "ein Bauplan")
    say(fx.money > 0, "Marken")
    say(fx.money < 0, "weniger Marken")
    say(fx.mats, "Rohstoffe")
    say(fx.ammo, "Munition")
    say(fx.use || fx.ration, "Vorräte")
    say(fx.note, "eine Notiz")
    say(fx.hp > 0, "Erholung")
    say(fx.hp < 0, "eine Verletzung")
    say(fx.rad > 0, "Strahlung")
    say(fx.rad < 0, "weniger Strahlung")
    say(fx.mend, "gepflegte Ausrüstung")
    say(fx.reveal, "Überblick über den Weg")
    say(fx.calm, "ein ruhigerer Weg")
    say(fx.alarm, "Aufmerksamkeit, die du nicht willst")
    if (fx.rep) for (const id of Object.keys(fx.rep)) say(true, fx.rep[id] > 0 ? "Ruf " + faction(id).by : "Ärger " + faction(id).by.replace("beim", "mit dem").replace("bei", "mit"))
    say(fx.xp > 0, "Erfahrung")
    return out
}
const isLasting = one => !!one && (!!one.flag && Object.keys(one.flag).some(id => one.flag[id] !== 0) || !!(one.fight && one.fight.win && one.fight.win.flag))
const upper = text => text.charAt(0).toUpperCase() + text.slice(1)
export function outcomeText(option) {
    const good = hintsOf(option.good), bad = hintsOf(option.bad), last = isLasting(option.good) || isLasting(option.bad) ? " Das wird jemand nicht vergessen." : ""
    if (!option.test) return (good.length ? upper(listed(good)) + "." : "Es geht einfach weiter.") + last
    return "Gelingt es: " + (good.length ? listed(good) : "nichts weiter") + ". Sonst: " + (bad.length ? listed(bad) : "nichts weiter") + "." + last
}

// ---- Answers at the current location. Each: { id, text, reason: "" or what is missing, chance: null|percent, why, cost: cost, needs, outcome }

const answer = (id, text, more) => Object.assign({ id, text, reason: "", chance: null, why: "", cost: null, needs: "", outcome: "" }, more)
const percent = part => Math.round(part * 100) + " %"
const caught = s => s.rules.wachsam ? "Sie bemerken dich, aber überraschen kann dich niemand." : "Sie überraschen dich."
const FIGHT_OPTIONS = {
    offen(state, s, spot) {
        const n = spot.fight.enemies.length, lurk = lurkOdds(state), sneak = sneakOdds(state, s, n)
        return [
            answer("kampf", "Angreifen", { outcome: "Der Kampf beginnt, ohne Vorteil für eine Seite." }),
            answer("lauern", "Auflauern", { chance: lurk.chance, why: lurk.why, outcome: "Gelingt es: " + (n > 1 ? "ein Gegner fehlt, und du beginnst verborgen" : "du beginnst verborgen") + ". Sonst: " + caught(s) }),
            answer("umgehen", "Umgehen", { chance: sneak.chance, why: sneak.why, outcome: "Gelingt es: Du kommst ohne Kampf und ohne Beute vorbei, mit etwas Erfahrung. Sonst: " + caught(s) })
        ]
    },
    fest: (state, s, spot) => [answer("kampf", spot.fight.ambush === "gegner" ? "Zur Waffe greifen" : "Kämpfen", { outcome: spot.fight.ambush === "gegner" ? s.rules.wachsam ? "Du hast mit einem offenen Auge geschlafen: Der Kampf beginnt, ohne Vorteil für eine Seite." : "Sie sind im Vorteil: Du beginnst mit weniger Aktionspunkten." : spot.fight.ambush === "held" ? "Du bist im Vorteil: Sie haben dich noch nicht gesehen." : "Der Kampf beginnt." })]
}
export const RISK_TEXT = { sturz: "ein Sturz", schnitt: "ein tiefer Schnitt", laerm: "Lärm, der Gegner anlockt", gift: "giftiger Staub", strahl: "Strahlung" }
// Rescue: after the fight you decide what else you do for those rescued. The standing applies to the faction that sent you
const rescues = state => !!state.trip.spot && state.trip.spot.kind === "ziel" && state.trip.spot.prize === "auftrag" && state.trip.mission.kind === "retten"
export function rescueOf(state, id) {
    const one = rescues(state) ? RESCUE.filter(each => each.id === id)[0] : null, quest = one ? state.quests.active.filter(each => each.id === state.trip.mission.id)[0] : null
    return one ? { done: one.done, fx: one.rep && quest ? { rep: { [quest.faction]: one.rep } } : one.fx || { xp: 1 } } : null
}
const OPTIONS = {
    fund(state, s, spot) {
        const risk = searchRisk(state, lawsOf(state))
        return [answer("rasch", "Rasch zugreifen", { outcome: "Ein Fundstück und etwas Kleinkram, ohne Risiko." }),
            answer("gruendlich", "Alles durchsuchen", { chance: 100 - risk, why: "Wahrnehmung " + state.hero.attrs.wa + " senkt das Risiko.", outcome: "Zwei Fundstücke und mehr Kleinkram. Mit " + risk + " % Wahrscheinlichkeit: " + RISK_TEXT[spot.risk] + "." })]
    },
    versteck: (state, s, spot) => hasKeys(s) ? [answer("te", "Mit dem Schlüsselbund öffnen", { outcome: "Einer der Schlüssel passt immer: ein seltener Fund." })] : ["te", "st"].map(id => {
        const how = openOdds(state, id)
        return answer(id, id === "te" ? "Den Mechanismus überlisten" : "Aufbrechen", { reason: spot.tried.indexOf(id) >= 0 ? "Das hast du schon versucht." : "", chance: how.chance, why: how.why, outcome: "Gelingt es: ein seltener Fund. Sonst: " + (id === "te" ? "Es bleibt nur noch rohe Kraft." : percent(HIDEOUT.hurt) + " der Lebenspunkte.") })
    }),
    raetsel(state, s, spot) {
        const how = forceOdds(state)
        return [answer("gewalt", "Aufbrechen", { chance: how.chance, why: how.why, outcome: "Gelingt es: die Beute, aber keine Erfahrung fürs Lösen. Sonst: " + percent(PUZZLE.force.hurt + (spot.prize ? GOAL_AGAIN : 0)) + " der Lebenspunkte" + (spot.prize ? ", und alles beginnt von vorn." : state.trip.region === "morgenrot" ? ", und der Hausalarm geht los." : ", und das Schloss ist verloren.") })]
    },
    rast(state, s) {
        const rest = lawsOf(state).rest, have = rationsOf(state), worn = EQUIP.filter(slot => { const item = state.hero.equip[slot]; return item && item.dur < durMaxOf(item) }).length
        return [answer("schlafen", "Schlafen", { outcome: "Heilt " + percent(CAMP.sleep * rest) + " der Lebenspunkte und senkt die Strahlung um " + -CAMP.rad + "." }),
            answer("kochen", "Etwas Warmes kochen", { reason: have < CAMP.cook.food ? "Dir fehlt eine Eintopfdose." : "", cost: { lines: [plural(CAMP.cook.food, "Eintopfdose", "Eintopfdosen") + " (du hast " + have + ")"] }, outcome: "Heilt " + percent(CAMP.cook.heal * rest) + " der Lebenspunkte." }),
            answer("flicken", "Ausrüstung flicken", { reason: worn ? "" : "Alles, was du trägst, ist heil.", outcome: "Bis zu " + CAMP.mend + " Haltbarkeit für jedes getragene Stück." }),
            answer("umsehen", "Die Umgebung auskundschaften", { outcome: "Der ganze Weg wird sichtbar, und beim nächsten Kampf fehlt ein Gegner." })]
    },
    haendler: (state, s, spot) => spot.wares.map((ware, i) => answer("ware" + i, ware.item ? itemName(ware.item) : ware.n + " × " + use(ware.use).name, {
        reason: ware.sold ? "Verkauft." : moneyOf(state) < ware.price ? "Dir fehlen " + plural(ware.price - moneyOf(state), "Marke", "Marken") + "." : "", cost: { lines: [plural(ware.price, "Marke", "Marken") + " (du hast " + thousands(moneyOf(state)) + ")"] }, outcome: ware.item ? "Kommt in den Rucksack." : "Kommt in Gürtel und Rucksack."
    })),
    ziel: (state, s, spot) => rescues(state) ? RESCUE.map(one => answer(one.id, one.text, { outcome: upper(listed(hintsOf(rescueOf(state, one.id).fx))) + ". Damit ist der Auftrag am Ort erledigt, dazu die Beute vom Ziel." })) : [answer("nehmen", spot.prize === "auftrag" ? "Tun, wofür du gekommen bist" : "Alles durchsuchen", { outcome: spot.prize === "auftrag" ? "Damit ist der Auftrag am Ort erledigt. Dazu die Beute vom Ziel." : "Die Beute vom Ziel. Danach geht es nach Hause." })],
    ereignis: (state, s, spot) => event(spot.event).options.map((one, i) => {
        const need = needOf(state, one.need), cost = costOf(state, s, one.cost), test = one.test ? testOdds(state, s, one.test) : null
        return answer("antwort" + i, one.text, { reason: need.reason || cost.short, chance: test ? test.chance : null, why: test ? test.why : "", cost, needs: need.says, outcome: outcomeText(one) })
    })
}
export function optionsOf(state, stats) {
    const trip = state.trip, spot = trip && trip.phase === "ort" ? trip.spot : null, s = stats || (spot && spot.open ? statsFor(state) : null)
    if (!spot || !spot.open) return []
    return spot.fight ? FIGHT_OPTIONS[spot.fight.locked ? "fest" : "offen"](state, s, spot) : OPTIONS[spot.kind](state, s, spot)
}
// May you simply move on here? "" or why not
export function stayReason(state) {
    const spot = state.trip.spot
    if (!spot || !spot.open) return ""
    if (spot.fight) return "Sie stehen zwischen dir und dem Weg."
    // If you cannot afford a single answer, you move on without one. Otherwise you would be stuck here forever
    if (spot.kind === "ereignis") return optionsOf(state).some(one => !one.reason) ? "Entscheide dich zuerst." : ""
    return spot.kind === "ziel" ? "Dafür bist du hergekommen." : spot.kind === "raetsel" && spot.prize ? "Ohne das hier war der Weg umsonst." : ""
}

// ---- Effects

export const logLine = (d, text, most) => { d.trip.log.push({ text }); if (d.trip.log.length > most) d.trip.log.splice(0, d.trip.log.length - most) }
export function learn(d, amount, out) {
    const got = gainXp(d, amount, out, d.trip.lv)
    d.trip.xp += got
    return got
}
// Carries out an effect. → { text, good, lines, note, loot: loot, fight: null|fight }
export function applyEffect(d, fx, out, good, law) {
    const s = fx.hp || fx.rad ? statsFor(d) : null, trip = d.trip, lv = trip.lv, unit = XP_PER_FIGHT(lv) * EVENT.xp, loot = noLoot(), lines = []
    if (fx.money > 0) loot.money += Math.max(1, Math.round(moneyUnit(lv) * fx.money))
    if (fx.money < 0) { const n = Math.min(moneyOf(d), Math.round(moneyUnit(lv) * -fx.money)); if (n) { payMoney(d, n); lines.push("−" + plural(n, "Marke", "Marken")) } }
    if (typeof fx.mats === "number") lootMats(d, loot.mats, matsUnit(lv) * fx.mats, trip.region, lv, trip.stage)
    else if (fx.mats) for (const id of Object.keys(fx.mats)) loot.mats[id] = (loot.mats[id] || 0) + fx.mats[id]
    if (fx.use) for (const id of Object.keys(fx.use)) loot.uses[id] = (loot.uses[id] || 0) + fx.use[id]
    if (fx.ration) loot.uses.ration = (loot.uses.ration || 0) + fx.ration
    if (fx.ammo) lootAmmo(d, loot.ammo, fx.ammo * EVENT.ammo)
    if (fx.plan) { loot.plan = rollPlan(d, { lv, known: d.base.known }); if (!loot.plan) loot.money += Math.round(moneyUnit(lv)) }
    if (fx.note) loot.note = lootNote(d, trip.region, fx.note === true ? null : fx.note)
    if (fx.item) for (let i = 0; i < (fx.item.n || 1); i++) {
        const item = lootItem(d, { region: trip.region, lv: lootLevel(d, law), stage: trip.stage, boost: law.luck, min: i === 0 ? fx.item.min : 0, kinds: fx.item.kinds, classes: fx.item.classes, slots: fx.item.slots, base: fx.item.base })
        if (item) loot.items.push(item)
    }
    if (fx.hp > 0) { const n = heal(d, fx.hp / 100, false, s); if (n) lines.push("+" + thousands(n) + " Lebenspunkte") }
    if (fx.hp < 0) { const n = hurt(d, -fx.hp / 100, s.hpMax); if (n) lines.push("−" + thousands(n) + " Lebenspunkte") }
    if (fx.rad) { const n = radiate(d, fx.rad, s); if (n) lines.push((n > 0 ? "+" : "−") + String(Math.abs(n)).replace(".", ",") + " Strahlung") }
    if (fx.mend) { const n = mendWorn(d, fx.mend); if (n) lines.push(plural(n, "Stück", "Stücke") + " gepflegt") }
    if (fx.reveal) { for (const row of trip.layers) for (const node of row) node.known = true; lines.push("Der ganze Weg liegt offen") }
    if (fx.calm) { trip.calm += fx.calm; lines.push(fx.calm === 1 ? "Beim nächsten Kampf fehlt ein Gegner" : "In den nächsten " + fx.calm + " Kämpfen fehlt je ein Gegner") }
    if (fx.alarm) { trip.alarm += fx.alarm; lines.push(fx.alarm === 1 ? "Beim nächsten Kampf kommt einer mehr" : "In den nächsten " + fx.alarm + " Kämpfen kommt je einer mehr") }
    if (fx.flag) for (const id of Object.keys(fx.flag)) { if (fx.flag[id] === 0) delete d.world.flags[id]; else d.world.flags[id] = fx.flag[id] }
    if (fx.rep) for (const id of Object.keys(fx.rep)) { addRep(d, id, fx.rep[id], out); lines.push(faction(id).name + ": Ansehen " + signed(fx.rep[id])) }
    if (fx.xp) lines.push("+" + thousands(learn(d, unit * fx.xp, out)) + " Erfahrung")
    collect(d, loot, out)
    return { text: fx.t, good, lines, note: loot.note, loot, fight: fx.fight ? makeFight(eventFoes(d, law, fx.fight), { ambush: fx.fight.ambush ? "gegner" : null, win: fx.fight.win || null, locked: true }) : null }
}

// ---- Moos on the road

const MED = ["binde", "tasche", "salbe", "jod", "flick"]
export function makeWares(d, s) {
    const trip = d.trip, mood = flagOf(d, "moos"), rate = Math.max(PEDLAR.least, PEDLAR.price * (mood === 1 ? PEDLAR.friend : mood === -1 ? PEDLAR.foe : 1) * (1 - (s.all.handel || 0) / 100)), out = []
    for (let i = 0; i < 2; i++) { const item = lootItem(d, { region: trip.region, lv: trip.lv, stage: trip.stage, min: 1, max: 3 }); if (item) out.push({ item, use: null, n: 1, price: Math.max(2, Math.round(valueOf(item) * rate)), sold: false }) }
    out.push({ item: null, use: "ration", n: 3, price: Math.max(2, Math.round(3 * use("ration").value * rate)), sold: false })
    const med = pick(d, MED.filter(id => use(id).from <= trip.lv + 1)), extra = {}
    out.push({ item: null, use: med, n: 2, price: Math.max(2, Math.round(2 * use(med).value * rate)), sold: false })
    lootUse(d, extra, trip.lv)
    const more = Object.keys(extra)[0]
    if (more && more !== "ration" && more !== med) out.push({ item: null, use: more, n: 1, price: Math.max(2, Math.round(use(more).value * rate)), sold: false })
    return out
}

// ---- Puzzles

export function puzzleWish(d, s, kind) {
    const lv = d.trip.lv, rules = s.rules
    return { kind: kind || weighted(d, Object.keys(PUZZLE_KINDS), id => PUZZLE_KINDS[id]), level: lv >= PUZZLE.level[1] ? 2 : lv >= PUZZLE.level[0] ? 1 : 0, tries: rules.dietrich ? rules.dietrich.tries : 0 }
}
export const alarmFoes = (d, law) => { const out = [], pool = poolOf(d, d.trip.region, ["maschine"]); for (let i = 0; i < law.alarm; i++) out.push({ id: pick(d, pool)[0], lv: d.trip.lv, elite: null }); return out }

// ---- Consumables outside of a fight

// What a consumable brings now: { reason, text }
export function useNow(state, s, id) {
    const one = use(id), act = one ? one.act : null, hero = state.hero, item = hero.equip[hero.active]
    if (!one) return { reason: "Dieses Fach ist leer.", text: "" }
    if (act.heal || act.regen) { const part = (act.heal || act.regen * act.turns) * (1 + (s.all.heil || 0) / 100), n = Math.min(s.hpMax - hero.hp, Math.round(s.hpMax * part)); return { reason: n > 0 ? "" : "Du bist unverletzt.", text: "+" + thousands(Math.max(0, n)) + " Lebenspunkte" } }
    if (act.rad) return { reason: hero.rad > 0 ? "" : "Du hast keine Strahlung abbekommen.", text: "−" + String(round1(Math.min(hero.rad, -act.rad))).replace(".", ",") + " Strahlung" }
    if (act.repair) { const n = item ? Math.min(act.repair, durMaxOf(item) - item.dur) : 0; return { reason: !item ? "Du hältst keine Waffe in der Hand." : n > 0 ? "" : "Deine Waffe ist heil.", text: item ? itemName(item) + ": +" + Math.round(Math.max(0, n)) + " Haltbarkeit" : "" } }
    return { reason: "Nur für den Kampf.", text: one.text }
}
export function applyUse(d, id, s) {
    const act = use(id).act, item = d.hero.equip[d.hero.active], says = useNow(d, s, id)
    if (act.heal || act.regen) heal(d, act.heal || act.regen * act.turns, true, s)
    if (act.rad) radiate(d, act.rad, s)
    if (act.repair && item) item.dur = Math.round(Math.min(durMaxOf(item), item.dur + act.repair) * 100) / 100
    return use(id).name + ": " + says.text + "."
}

// ---- For measuring and testing: how much value in materials something has
