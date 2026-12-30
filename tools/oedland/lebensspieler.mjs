// Test player for whole lives: a person who plays sensibly, but not perfectly. It only reads the views and sends their actions, exactly like the UI.
//   newLife(style, difficulty, seed, manner) → life = { state, mind, sum }, plain JSON, can be saved and continued     style: gewehr | nahkampf | technik | heimlichkeit
//                                         manner: ausgewogen (if omitted) | vorsichtig | draufgaenger, see MANNERS
//   playTrip(life, options)            → report on a stay at the base and one expedition. options: { check: require check(state) after every action, watch(state, action, items) }
//   isOverLife(life)                   → "Unrelenting" and fallen
// This is how it is imperfect: it overlooks some of the upgrades, does not solve every puzzle, only roughly estimates routes, does not always build the best first.
// Fights are decided by choose() from spieler.mjs. Added here are only fleeing, items before hard fights and saving things for the final boss.
import { apply, check, isOver, newGame } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { chance, pick, weighted } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { LOAD } from "../../modules/ch.paperhub.oedland/rules/balance/held.mjs"
import { AMMO, CLASSES, weapon } from "../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { MATS, USES } from "../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { region } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { DAY_STEPS } from "../../modules/ch.paperhub.oedland/rules/balance/basis.mjs"
import { REP_RANKS } from "../../modules/ch.paperhub.oedland/rules/balance/auftrag.mjs"
import { attributeStats, heroStats, talentBlocked } from "../../modules/ch.paperhub.oedland/rules/held.mjs"
import { beltView, capacity, detailView, listView, moduleView } from "../../modules/ch.paperhub.oedland/rules/inventar.mjs"
import { clutterOf, forgeView, fuseView, recipeView, recipesView, repairView, salvageView } from "../../modules/ch.paperhub.oedland/rules/handwerk.mjs"
import { baseView, researchView, restView, roomView } from "../../modules/ch.paperhub.oedland/rules/basis.mjs"
import { sellQuote, sellView, tradersView, traderView, offerView } from "../../modules/ch.paperhub.oedland/rules/handel.mjs"
import { boardView, factionsView, journalView, storyView } from "../../modules/ch.paperhub.oedland/rules/missionen.mjs"
import { enemyStep, fleeView, moveOptions, useOptions } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { mapView, regionView, tripView } from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { solvePuzzle } from "../../modules/ch.paperhub.oedland/rules/raetsel.mjs"
import { STYLES, choose } from "./spieler.mjs"

// ---- What makes this person. After calibration these numbers stay as they are.

const HUMAN = {
    over: 1,                // this many levels a goal may lie above them
    pursue: 78,             // percent with which they follow the story as soon as it seems feasible
    way: { kampf: 1.2, elite: 1.7, fund: 1.7, raetsel: 1.5, ereignis: 1.1, versteck: 2.6 },  // what a place on the map is worth to them while they are healthy
    around: 0,              // from this chance in percent on they avoid every fight, 0: only when injured
    lurk: 66,               // from this chance on they ambush; whoever already sneaks does so 14 earlier
    boss: 0,                // this many levels more they dare against the final boss
    heals: 7,               // this many bandages they want to have with them
    mood: { heal: 0.5, cover: 1 },   // in a fight, see choose() in spieler.mjs
    overlook: 12,           // percent of the upgrades that they do not see today
    solve: 85,              // percent of the puzzles they solve instead of breaking them open or leaving them
    reserve: [15, 3],       // marks they keep back for stew and bandages: base amount and per level
    healAt: 0.6,            // below this share of hit points they reach for a bandage on the way
    turnAt: 0.34,           // below this they turn back without healing items
    fleeAt: 0.24,           // below this they think about fleeing in a fight
    restAt: 0.75,           // below this they rest before setting out
    bossAt: 0.7,            // they have to be this healthy for a final boss
    wear: 0.62              // this much of their carrying capacity the worn equipment may weigh
}
// Two deliberately different ways of playing, to cross-check the numbers. Not calibrated, just far apart
export const MANNERS = {
    ausgewogen: HUMAN,
    // Collects, avoids fights, only takes safe goals, turns back early, heals early, holds money back
    vorsichtig: Object.assign({}, HUMAN, { solve: 95, reserve: [40, 6], healAt: 0.75, turnAt: 0.5, fleeAt: 0.36, restAt: 0.9, bossAt: 0.88, over: 0, pursue: 55, way: { kampf: 0.3, elite: -2, fund: 2.4, raetsel: 2, ereignis: 1.2, versteck: 3 }, around: 62, lurk: 58, boss: -1, heals: 10, mood: { heal: 0.65, cover: 1.8 } }),
    // Looks for fights and elites, goes above their level, heals late, never flees, spends everything
    draufgaenger: Object.assign({}, HUMAN, { overlook: 20, solve: 55, reserve: [4, 1], healAt: 0.4, turnAt: 0.15, fleeAt: 0, restAt: 0.5, bossAt: 0.45, over: 2, pursue: 95, way: { kampf: 2.4, elite: 3, fund: 1, raetsel: 0.6, ereignis: 1.2, versteck: 1.6 }, lurk: 200, boss: 1, heals: 4, mood: { heal: 0.32, cover: 0.4 } })
}
const human = life => MANNERS[life.mind.manner || "ausgewogen"]
const HANDS = ["prim", "sek", "nah"], CLASS_NAME = {}, CLASS_ID = {}, MAT_ID = {}, MAT_VALUE = {}, USE_NAME = {}, AMMO_NAME = {}
for (const one of CLASSES) { CLASS_NAME[one.id] = one.name; CLASS_ID[one.name] = one.id }
for (const one of MATS) { MAT_ID[one.name] = one.id; MAT_VALUE[one.id] = one.value }
for (const one of USES) USE_NAME[one.id] = one.name
for (const one of AMMO) AMMO_NAME[one.id] = one.name
const MASTERY_OF = { gewehr: ["ruhe", "wucht", "leben", "haut"], nahkampf: ["leben", "wucht", "haut", "glueck"], technik: ["werk", "wucht", "leben", "haut"], heimlichkeit: ["schatten", "wucht", "glueck", "leben"] }

export function newLife(style, difficulty, seed, manner) {
    const state = newGame({ name: "Probe", face: "h_1", origin: STYLES[style].origin, difficulty }, seed)
    return { state: JSON.parse(JSON.stringify(state)), mind: { style, manner: manner || "ausgewogen", rng: (seed * 2654435761 + 97) >>> 0, trips: 0, caution: 0, failed: {}, recent: [], tried: {}, asked: {} }, sum: { uses: {}, weapons: {}, cls: {}, mods: {}, wares: {}, refused: {} } }
}
export const isOverLife = life => isOver(life.state)

// ---- Act and record

const matsWorth = mats => { let n = 0; for (const id of Object.keys(mats)) n += mats[id] * (MAT_VALUE[id] || 0); return n }
const bump = (map, key, n) => { map[key] = (map[key] || 0) + (n === undefined ? 1 : n) }
const SPENT = { "handel.kaufen": "kauf", "handel.verkaufen": "verkauf", "basis.ausbauen": "ausbau", "basis.forschen": "forschung", "werk.reparieren": "reparatur", "werk.heben": "heben", "werk.seltenheit": "heben", "werk.zusatz": "heben", "werk.waffe": "herstellen", "werk.teil": "herstellen", "werk.modul": "herstellen", "werk.mittel": "herstellen", "werk.verbinden": "verbinden", "held.umlernen": "umlernen" }
function act(life, action) {
    const before = life.state, done = apply(before, action)
    if (!done.ok) throw new Error("Rejected: " + JSON.stringify(action).slice(0, 300) + " → " + done.error)
    life.state = done.state
    if (life.options.check) { const bad = check(done.state); if (bad) throw new Error("State invalid after " + JSON.stringify(action).slice(0, 200) + ": " + bad) }
    if (life.options.watch) life.options.watch(done.state, action, done.items)
    note(life, before, action, done)
    return done
}
function note(life, before, action, done) {
    const log = life.log, sum = life.sum, type = action.type, now = done.state
    let money = now.goods.money - before.goods.money
    if (type === "tour.zug" && action.action.type === "mittel") { const slot = before.battle.kit.belt[action.action.at]; if (slot) { bump(sum.uses, slot.id); bump(log.uses, slot.id) } }
    if (type !== "tour.zug" && type !== "tour.gegner") {
        const worth = matsWorth(now.goods.mats) - matsWorth(before.goods.mats)
        let mats = worth
        for (const one of done.items) {
            if (one.kind === "erfolg") { const n = parseInt(one.reward[0].text.replace(/\D/g, ""), 10); bump(log.money, "erfolge", n); money -= n }
            else if (one.kind === "lieferung" && !one.short) { bump(log.money, "lieferung", one.money); money -= one.money; const m = matsWorth(one.mats); bump(log.mats, "lieferung", m); mats -= m }
        }
        const from = SPENT[type] || (type.indexOf("mission.") === 0 ? (action.id === "haupt" || type === "mission.wahl" ? "geschichte" : "auftrag") : type.indexOf("tour.") === 0 ? "expedition" : type)
        if (money) bump(log.money, from, money)
        if (Math.abs(mats) > 0.01) bump(log.mats, from, mats)
    }
    for (const one of done.items) {
        if (one.kind === "besiegt") { bump(log.kills, one.cls || "sonst"); bump(sum.cls, one.cls || "sonst") }
        else if (one.kind === "kampfende") log.fights.push({ r: one.result, n: one.rounds, b: life.fightBoss ? 1 : 0, f: one.foes, hp: Math.round(one.hp * 100) / 100, from: life.fightFrom, e: life.fightElite ? 1 : 0, w: life.fightWeapon, g: life.fightGroup })
        else if (one.kind === "beute") { const kind = one.k || "?", rar = one.rarity && one.rarity.id !== undefined ? one.rarity.id : one.rarity; bump(log.found, kind + rar) }
        else if (one.kind === "stufe") log.levels.push(one.level)
        else if (one.kind === "erfahrung") log.xp += one.n || 0
        else if (one.kind === "ausbau") log.built.push(one.room + one.level)
        else if (one.kind === "forschung") log.studied.push(one.id)
        else if (one.kind === "mittel") { bump(sum.uses, one.id); bump(log.uses, one.id) }
        else if (one.kind === "auftrag") bump(log.quests, one.state)
        else if (one.kind === "kapitel") log.chapter = one.chapter
        else if (one.kind === "ende") log.ending = one.id
        else if (one.kind === "tiefe") log.depth = one.n
        else if (one.kind === "gebiet") log.stages.push(one.region + one.stage)
        else if (one.kind === "heimkehr") { log.outcome = one.outcome; log.steps = one.steps; log.hp = Math.round(one.hp * 100) / 100 }
        else if (one.kind === "umgangen") log.around++
        else if (one.kind === "raetsel") log.puzzles.push(one.ok ? one.clean ? 2 : 1 : 0)
        else if (one.kind === "verkauf") { log.sold += one.n || 1 }
        else if (one.kind === "zerlegt") log.scrapped += one.n || 1
    }
}
const rand = (life, percent) => chance(life.mind, percent)
const reserveOf = life => human(life).reserve[0] + human(life).reserve[1] * life.state.hero.level
const spare = life => Math.max(0, life.state.goods.money - reserveOf(life))

// ---- Collect the reward

function collectRewards(life) {
    for (let i = 0; i < 16; i++) {
        const v = storyView(life.state)
        if (!v.over && v.ready) {
            if (v.choice) { const open = v.choice.options.filter(one => one.can); if (open.length) { act(life, pick(life.mind, open).action); continue } }
            else if (v.can) { act(life, v.action); continue }
        }
        const card = journalView(life.state).active.filter(one => one.turnIn && !one.turnInReason)[0]
        if (!card) return
        act(life, card.turnIn)
        life.log.quest.push([card.kind, card.region, life.state.day - (life.mind.asked[card.id] || life.state.day)])
        delete life.mind.asked[card.id]
    }
}

// ---- Distribute points

function grow(life) {
    const style = STYLES[life.mind.style]
    for (let i = 0; i < 12 && life.state.hero.attrPoints > 0; i++) {
        const hero = life.state.hero, spent = Math.floor(hero.level / 3) - hero.attrPoints, first = spent % (spent < 12 ? 2 : 4)
        const order = style.attrs.slice(first).concat(style.attrs.slice(0, first), ["au", "in", "st", "te", "wa", "be", "gl"]), id = order.filter(one => hero.attrs[one] < 16)[0]
        if (!id || !attributeStats(id, hero.attrs[id])) break
        act(life, { type: "held.attribut", id })
    }
    for (let i = 0; i < 50 && life.state.hero.talentPoints > 0; i++) {
        const want = {}
        let id = null
        for (const one of style.talents) { want[one] = (want[one] || 0) + 1; if (want[one] > (life.state.hero.talents[one] || 0) && !talentBlocked(life.state.hero, one)) { id = one; break } }
        if (!id) break
        act(life, { type: "held.talent", id })
    }
    for (let i = 0; i < 30 && life.state.hero.masteryPoints > 0; i++) act(life, { type: "held.meisterschaft", id: weighted(life.mind, MASTERY_OF[life.mind.style], one => 4 - MASTERY_OF[life.mind.style].indexOf(one)) })
}

// ---- Equip. Works at the base and on the way

// Puts a piece on if it can be carried. Anything too heavy comes off again
function wear(life, row, slot) {
    const info = detailView(life.state, { id: row.id, slot }), old = life.state.hero.equip[slot], load = capacity(life.state).load
    if (!info || info.reason) return false
    act(life, { type: "inv.anlegen", id: row.id, slot })
    const now = heroStats(life.state, { weapons: false })
    let kg = 0
    for (const one of Object.keys(life.state.hero.equip)) if (life.state.hero.equip[one]) kg += detailView(life.state, { id: life.state.hero.equip[one].id }).item.kg
    if (old && kg > now.carry * human(life).wear && capacity(life.state).load > load + 0.005) { act(life, { type: "inv.anlegen", id: old.id, slot }); return false }
    if (row.k === "w") life.log.changed.push([slot, row.base, row.lv, row.rarity.id])
    else life.log.dressed++
    return true
}
// If nothing has changed since the last look into the chest, they do not look again
const bagKey = (life, kind) => { const hero = life.state.hero, list = life.state.trip ? life.state.trip.items : life.state.stash.items; return kind + hero.level + ":" + Object.keys(hero.equip).map(slot => { const one = hero.equip[slot]; return one ? one.id + (one.k === "w" ? Object.keys(one.mods).map(each => one.mods[each] ? one.mods[each].id : 0).join("-") : "") : 0 }).join(",") + ":" + list.filter(one => kind === "m" ? one.k === "m" : one.k !== "m").map(one => one.id).join(",") }
function outfit(life) {
    if (life.sawKit === bagKey(life, "k")) return
    dress(life)
    life.sawKit = bagKey(life, "k")
}
function tinker(life) {
    if (life.sawMods === bagKey(life, "m")) return
    fitMods(life)
    life.sawMods = bagKey(life, "m")
}
function dress(life) {
    const style = STYLES[life.mind.style], blind = {}
    for (let turn = 0; turn < 14; turn++) {
        const row = listView(life.state, { sort: "staerke" }).rows.filter(one => one.k === "g" && one.better === 1 && !blind[one.id])[0]
        if (!row) break
        blind[row.id] = true
        if (!rand(life, human(life).overlook)) wear(life, row, row.slot)
    }
    for (const slot of HANDS) for (let turn = 0; turn < 3; turn++) {
        const worn = life.state.hero.equip[slot], wanted = style[slot], fits = worn && wanted.indexOf(weapon(worn.base).cls) >= 0
        const rows = listView(life.state, { sort: "staerke", slot }).rows.filter(one => one.k === "w" && !blind[slot + one.id])
        // Preferably the type they know. Something unfamiliar only if it is better and happens to tempt them
        const row = rows.filter(one => wanted.indexOf(CLASS_ID[one.kind]) >= 0 && (!worn || (fits ? one.better === 1 : one.better >= 0)))[0] || rows.filter(one => wanted.indexOf(CLASS_ID[one.kind]) < 0 && (!worn || one.better === 1) && !life.mind.tried[one.id])[0]
        if (!row) break
        blind[slot + row.id] = true
        if (wanted.indexOf(CLASS_ID[row.kind]) < 0) { life.mind.tried[row.id] = 1; if (worn && !rand(life, 12)) continue }
        if (!rand(life, human(life).overlook)) wear(life, row, slot)
    }
    if (life.state.hero.active !== style.hand && life.state.hero.equip[style.hand]) act(life, { type: "inv.waffe", active: style.hand })
}
function fitMods(life) {
    for (const slot of HANDS) {
        const item = life.state.hero.equip[slot]
        if (item) for (const place of Object.keys(item.mods)) {
            const v = moduleView(life.state, { weapon: item.id, slot: place, per: 1 })
            if (v && v.rows.length && v.rows[0].better === 1 && !rand(life, human(life).overlook)) { act(life, { type: "inv.modul", weapon: item.id, slot: place, mod: v.rows[0].id }); bump(life.sum.mods, v.rows[0].base) }
        }
    }
}

// ---- Build and research

// Resources that a story step requires
function storyWants(life) {
    const v = storyView(life.state), out = { money: 0, mats: {} }
    if (v.over || v.region) return out
    for (const goal of v.goals) if (MAT_ID[goal.text]) out.mats[MAT_ID[goal.text]] = goal.of; else if (goal.text === "Marken") out.money = goal.of
    return out
}
// Resources that a running delivery order requires
function questWants(life) {
    const out = {}
    for (const card of journalView(life.state).active) if (card.kind === "sammeln") for (const goal of card.goals) if (MAT_ID[goal.text]) out[MAT_ID[goal.text]] = (out[MAT_ID[goal.text]] || 0) + goal.of
    return out
}
const ROOM_FIRST = ["schmiede", "wasser", "kranken", "werkstatt", "forschung", "handel", "generator", "gewaechs", "lager"]
// Rooms in the order in which they want them. Only those that lack nothing but marks and resources
function roomWishes(life) {
    const rooms = baseView(life.state).rooms, wishes = [], story = storyView(life.state), asked = !story.over && !story.region ? story.goals.map(one => one.text) : []
    let starved = 0
    for (const one of rooms) {
        if (one.state === "fertig") continue
        const up = roomView(life.state, one.id).upgrade
        if (up.needs.some(need => need.id === "power" && !need.ok)) starved++
        if (up.needs.some(need => !need.ok)) continue
        const goal = asked.some(text => text.indexOf(one.name + " auf Stufe") === 0)
        wishes.push({ id: one.id, up, weight: ROOM_FIRST.indexOf(one.id) * 2 + one.stage * 6 - (goal ? 60 : 0) - (one.id === "lager" && life.state.stash.items.length > capacity(life.state).max * 0.8 ? 20 : 0) })
    }
    for (const one of wishes) if (one.id === "generator" && starved) one.weight -= 6 + starved * 4
    wishes.sort((a, b) => a.weight - b.weight || ROOM_FIRST.indexOf(a.id) - ROOM_FIRST.indexOf(b.id))
    return wishes
}
const lineOf = (cost, id) => { for (const one of cost.lines) if (one.id === id) return one; return null }
function build(life) {
    for (let turn = 0; turn < 8; turn++) {
        const list = roomWishes(life), story = storyWants(life), quest = questWants(life)
        const free = one => one.up.cost.lines.every(line => line.id === "marken" ? line.have - line.need >= reserveOf(life) + story.money : line.have - line.need >= (story.mats[line.id] || 0) + (quest[line.id] || 0))
        const at = list.findIndex(one => one.up.can && free(one))
        if (at < 0) return
        // If the more important one only lacks a little money, they usually save up for it
        const first = list[0], gold = lineOf(first.up.cost, "marken"), mine = lineOf(list[at].up.cost, "marken")
        if (at > 0 && gold && mine && !gold.ok && gold.have > gold.need * 0.7 && first.up.cost.lines.every(line => line.id === "marken" || line.ok) && rand(life, 60)) return
        act(life, list[at].up.action)
    }
}
function study(life) {
    const v = researchView(life.state), story = storyWants(life)
    if (!v.stage || v.active) return
    const open = [].concat(...v.branches.map(one => one.projects)).filter(one => one.state === "offen" && one.can && one.cost.lines.every(line => line.id === "marken" ? line.need <= spare(life) : line.have - line.need >= (story.mats[line.id] || 0)))
    if (open.length) act(life, weighted(life.mind, open, one => 6 - one.row).action)
}

// ---- Crafting

function fuse(life) {
    for (let turn = 0; turn < 6; turn++) {
        const one = fuseView(life.state).groups.filter(each => each.can && each.cost.lines.every(line => line.id !== "marken" || line.need <= spare(life) * 0.5))[0]
        if (!one) return
        act(life, { type: "werk.verbinden", ids: one.ids })
        life.log.fused++
    }
}
function repair(life) {
    const v = repairView(life.state)
    if (v.reason || !v.worn.rows.length || v.worn.rows[0].percent > 62) return
    if (v.worn.can && (v.worn.money <= life.state.goods.money * 0.6 || v.worn.money <= spare(life))) { act(life, { type: "werk.reparieren", alles: true }); return }
    // If it is not enough for everything, first whatever is in the worst shape
    for (let turn = 0; turn < 6; turn++) { const row = repairView(life.state).worn.rows.filter(one => one.percent < 55 && one.can && one.money <= life.state.goods.money * 0.5)[0]; if (!row) return; act(life, { type: "werk.reparieren", id: row.id }) }
}
const wornIn = (state, slot) => state.hero.equip[slot] ? detailView(state, { id: state.hero.equip[slot].id }).item : null
function forge(life) {
    const style = STYLES[life.mind.style], order = [style.hand, "koerper", "helm", "hose", style.hand === "prim" ? "sek" : "prim"], story = storyWants(life)
    let done = 0
    for (const slot of order) {
        const item = life.state.hero.equip[slot]
        if (!item || done >= 2) continue
        const v = forgeView(life.state, item.id), fine = step => step.can && step.cost.lines.every(line => line.id === "marken" ? line.need <= spare(life) * 0.5 : line.have - line.need >= (story.mats[line.id] || 0))
        if (v.refine.can && fine(v.refine) && slot === style.hand) { act(life, v.refine.action); life.log.refined++; done++; continue }
        if (item.lv > life.state.hero.level - 2 || (item.rar < 1 && slot !== style.hand)) continue
        const step = v.raise.filter(fine).pop()
        if (step && rand(life, 75)) { act(life, step.action); life.log.raised += step.n; done++ }
    }
}
// What they could carry but do not find, they build themselves
function craft(life) {
    const style = STYLES[life.mind.style], story = storyWants(life), slots = [style.hand, "koerper", "helm", "hose", "schuh", "hand", "ruck", "zub1"], fine = cost => cost.lines.every(line => line.id === "marken" ? line.need <= spare(life) * 0.6 : line.have - line.need >= (story.mats[line.id] || 0))
    let done = 0
    for (const slot of slots) {
        if (done >= 2) return
        const worn = wornIn(life.state, slot), isWeapon = HANDS.indexOf(slot) >= 0
        if (worn && (worn.lv > life.state.hero.level - 3 || worn.rarity.id >= 3)) continue
        const groups = isWeapon ? style[slot] : [slot.replace(/\d/, "")]
        let best = null
        for (const group of groups) for (const row of recipesView(life.state, { kind: isWeapon ? "w" : "g", group, known: true }).rows.filter(one => one.state === "bereit").sort((a, b) => b.from - a.from).slice(0, 2)) {
            const first = recipeView(life.state, { kind: row.kind, base: row.base, rar: 0 })
            for (const one of first.choices.filter(each => each.open).reverse()) {
                const v = one.value === 0 ? first : recipeView(life.state, { kind: row.kind, base: row.base, rar: one.value })
                if (v.can && fine(v.cost)) { if (!best || v.result.view.power > best.result.view.power) best = v; break }
            }
        }
        if (best && (!worn || best.result.view.power > worn.power * 1.06)) { const made = act(life, best.action); life.log.made.push(best.base); done++; if (made) continue }
    }
    // Empty slot on the weapon: a module for it
    const item = life.state.hero.equip[style.hand]
    if (!item || !rand(life, 60)) return
    for (const place of Object.keys(item.mods)) {
        if (item.mods[place] || moduleView(life.state, { weapon: item.id, slot: place }).total) continue
        const rows = recipesView(life.state, { kind: "m", group: place, known: true }).rows.filter(one => one.state === "bereit")
        for (const row of rows.slice(0, 5)) {
            const first = recipeView(life.state, { kind: "m", base: row.base, q: 1 }), top = first.choices.filter(one => one.open).pop(), v = top && top.value > 1 ? recipeView(life.state, { kind: "m", base: row.base, q: top.value }) : first, text = v.result.view.fits, name = CLASSES.filter(one => one.id === weapon(item.base).cls)[0].many
            if (v.can && fine(v.cost) && (text.indexOf("alle Waffen") >= 0 && !(weapon(item.base).cls === "nah" && text.indexOf("ausser") >= 0) || text.indexOf(name) >= 0)) { act(life, v.action); life.log.made.push(v.base); return }
        }
    }
}

// ---- Getting rid of things

// Everything they no longer need after equipping
function surplusOf(life) {
    const rows = listView(life.state, { sort: "wert" }).rows, room = capacity(life.state), tight = room.used > room.max * 0.75, kept = {}, out = []
    const wanted = {}
    for (const slot of HANDS) if (life.state.hero.equip[slot]) wanted[weapon(life.state.hero.equip[slot].base).cls] = true
    for (const one of rows) {
        if (one.fav || (one.rarity.id >= 5 && !tight)) continue
        if (one.k === "m") { const key = one.base + ":" + one.rarity.id; kept[key] = (kept[key] || 0) + 1; if (kept[key] > 3 || (tight && one.rarity.id < 2)) out.push(one); continue }
        if (one.k === "g" && one.better === 1) continue        // overlooked, they will notice it next time
        if (one.k === "w" && one.better === 1 && STYLES[life.mind.style][one.slot] && STYLES[life.mind.style][one.slot].indexOf(CLASS_ID[one.kind]) >= 0) continue
        out.push(one)
    }
    return out
}
// Does the next room lack money or material more?
function shortSide(life) {
    let gold = 0, mats = 0
    for (const one of roomWishes(life).slice(0, 3)) for (const line of one.up.cost.lines) { const gap = Math.max(0, line.need - line.have) * (MAT_VALUE[line.id] || 1); if (line.id === "marken") gold += gap; else mats += gap }
    return mats > gold ? "mats" : "gold"
}
function clearOut(life) {
    let list = surplusOf(life)
    const side = shortSide(life), cheap = list.filter(one => one.k !== "m" && one.rarity.id <= (side === "mats" ? 1 : 0) && (side === "mats" || one.value < 8)).map(one => one.id)
    if (cheap.length && salvageView(life.state, cheap).can) { act(life, { type: "werk.zerlegen", ids: cheap }); list = list.filter(one => cheap.indexOf(one.id) < 0) }
    const ids = {}
    for (const one of list) ids[one.id] = true
    const traders = tradersView(life.state).filter(one => one.here && one.open)
    for (const one of traders) {
        const v = sellView(life.state, one.id, {}), lot = []
        let left = v.purse
        for (const item of v.items) if (item.can && ids[item.id] && item.money > 0 && (item.money <= left || (left > item.money * 0.8 && !lot.length))) { lot.push(item.id); left -= item.money; if (left <= 2) break }
        if (lot.length) { const quote = sellQuote(life.state, one.id, { ids: lot }); if (quote.can) { act(life, quote.action); for (const id of lot) delete ids[id] } }
        // Ammunition they do not fire, and resources far beyond the need
        sellGoods(life, one.id)
    }
    const room = capacity(life.state), rest = Object.keys(ids).map(Number)
    if (rest.length && (room.used > room.max * 0.6 || rand(life, 25)) && salvageView(life.state, rest).can) act(life, { type: "werk.zerlegen", ids: rest })
}
function sellGoods(life, id) {
    const uses = {}, need = {}, story = storyWants(life), quest = questWants(life)
    for (const slot of HANDS) if (life.state.hero.equip[slot]) uses[weapon(life.state.hero.equip[slot].base).ammo] = true
    for (const one of roomWishes(life)) for (const line of one.up.cost.lines) need[line.id] = Math.max(need[line.id] || 0, line.need)
    for (const one of sellView(life.state, id, { n: 1 }).goods) {
        const most = one.kind === "ammo" ? (uses[one.id] ? 260 : 24) : one.kind === "mat" ? Math.max(30 / Math.max(1, MAT_VALUE[one.id] / 3), (need[one.id] || 0) * 1.6) + (story.mats[one.id] || 0) + (quest[one.id] || 0) : 14, n = Math.floor(one.have - most)
        if (!one.can || n < (one.kind === "use" ? 2 : 6)) continue
        const wish = { n }
        wish[one.kind] = one.id
        const quote = sellQuote(life.state, id, wish)
        if (quote.can && !quote.short) act(life, quote.action)
    }
}

// ---- Shopping

function shop(life) {
    const style = STYLES[life.mind.style]
    for (const one of tradersView(life.state).filter(each => each.here && each.open)) for (let turn = 0; turn < 3; turn++) {
        const v = traderView(life.state, one.id), money = spare(life)
        const good = v.offers.filter(each => {
            if (!each.can) return false
            if (each.kind === "plan") return each.money <= money * 0.35
            if (each.kind === "bundle") return each.money <= money * 0.25 && rand(life, 8)
            if (each.kind !== "item" || each.money > money * 0.55) return false
            if (each.trend !== 1) return false
            const info = offerView(life.state, one.id, each.at, 1), cls = CLASS_ID[info.view.kind]
            return !cls || info.against.some(row => style[row.slot].indexOf(cls) >= 0)
        })[0]
        if (!good || rand(life, human(life).overlook)) break
        act(life, { type: "handel.kaufen", trader: one.id, at: good.at, n: 1 })
        bump(life.log.bought, good.kind)
        if (good.kind === "item") { outfit(life); tinker(life) }
    }
}
// Buys up to n pieces of a ware wherever it is. most: it may cost this much
function fetch(life, kind, id, n, most) {
    let left = n, gold = most
    const name = kind === "use" ? USE_NAME[id] : kind === "ammo" ? AMMO_NAME[id] : MATS.filter(one => one.id === id)[0].name
    for (const one of tradersView(life.state).filter(each => each.here && each.open)) {
        if (left <= 0) break
        const offer = traderView(life.state, one.id).offers.filter(each => each.kind === kind && each.title === name)[0]
        if (!offer) continue
        for (let count = Math.min(left, offer.n); count > 0; count = Math.floor(count * 0.6)) {
            const v = offerView(life.state, one.id, offer.at, count)
            if (v.can && v.money <= gold) { act(life, v.action); left -= count; gold -= v.money; break }
        }
    }
    return left
}
function make(life, kind, id, n, freely) {
    const v = recipeView(life.state, { kind, base: id, n: 1 })
    if (!v || !v.can) return
    const each = kind === "ammo" ? parseInt(v.result.title.replace(/\s.*$/, "").replace(/\D/g, ""), 10) || 1 : 1, story = storyWants(life), quest = questWants(life), want = Math.min(v.most, Math.ceil(n / each))
    for (let count = want; count > 0; count--) {
        const one = recipeView(life.state, { kind, base: id, n: count })
        if (one.can && one.cost.lines.every(line => line.id === "marken" ? true : line.have - line.need >= (story.mats[line.id] || 0) + (quest[line.id] || 0) + (freely ? 0 : 10 / MAT_VALUE[line.id]))) { act(life, one.action); return }
    }
}
function ammoNeeds(life) {
    const style = STYLES[life.mind.style], out = {}
    for (const slot of HANDS) { const item = life.state.hero.equip[slot], base = item ? weapon(item.base) : null; if (base && base.mag) out[base.ammo] = Math.max(out[base.ammo] || 0, Math.min(200, Math.round(base.use * (slot === style.hand ? 34 : 14)))) }
    return out
}
function supply(life, food) {
    const goods = () => life.state.goods, have = id => goods().uses[id] || 0, belt = id => life.state.hero.belt.reduce((n, one) => n + (one && one.id === id ? one.n : 0), 0)
    // Food comes first, if need be with the last money
    if (have("ration") < food + 2) fetch(life, "use", "ration", food + 2 - have("ration"), goods().money)
    const ammo = ammoNeeds(life)
    for (const id of Object.keys(ammo)) if ((goods().ammo[id] || 0) < ammo[id]) { make(life, "ammo", id, ammo[id] - (goods().ammo[id] || 0), true); const gap = ammo[id] - (goods().ammo[id] || 0); if (gap > 0) fetch(life, "ammo", id, gap, goods().money * 0.5) }
    const heals = have("binde") + belt("binde") + 2 * (have("tasche") + belt("tasche")) + have("salbe") + belt("salbe")
    const most = human(life).heals
    if (heals < most) { make(life, "use", "tasche", 2); make(life, "use", "binde", most - heals); const now = have("binde") + belt("binde"); if (now < 4) fetch(life, "use", "binde", 5 - now, spare(life) * 0.4 + 8) }
    if (life.state.hero.rad > 25 && !have("jod") && !belt("jod")) { make(life, "use", "jod", 2); if (!have("jod")) fetch(life, "use", "jod", 1, spare(life) * 0.3) }
    for (const id of ["splitter", "brandsatz", "stoerdose"]) if (have(id) + belt(id) < 2 && rand(life, 50)) make(life, "use", id, 2)
    if (rand(life, 40)) for (const id of ["eisen", "zorn", "adler", "wachmacher"]) if (have(id) + belt(id) < 2) { make(life, "use", id, 1); break }
}
// Four slots: healing twice, one throwable, one item that suits the situation
function packBelt(life, area) {
    const n = id => (life.state.goods.uses[id] || 0) + life.state.hero.belt.reduce((sum, one) => sum + (one && one.id === id ? one.n : 0), 0), most = list => list.filter(id => n(id) > 0).sort((a, b) => n(b) - n(a) || list.indexOf(a) - list.indexOf(b))
    const held = life.state.hero.equip[life.state.hero.active], worn = held ? detailView(life.state, { id: held.id }).item : null, heals = ["tasche", "binde", "salbe"].filter(id => n(id) > 0), machines = area && area.enemies.filter(one => one.family === "Maschine").length > 1
    const throws = most(["splitter", "brandsatz"]).concat(n("stoerdose") ? ["stoerdose"] : []), buffs = most(["eisen", "zorn", "adler", "wachmacher", "rauch", "koeder"])
    const plan = heals.slice(0, 2)
    if (machines && n("stoerdose")) plan.push("stoerdose"); else if (throws.length) plan.push(throws[0])
    if ((life.state.hero.rad > 20 || (area && ["glasfelder", "nadel"].indexOf(area.id) >= 0)) && n("jod")) plan.push("jod")
    else if (worn && worn.dur < worn.durMax * 0.5 && n("flick")) plan.push("flick")
    for (const id of buffs.concat(heals.slice(2), throws, n("flick") ? ["flick"] : [], n("jod") ? ["jod"] : [])) if (plan.length < 4 && plan.indexOf(id) < 0) plan.push(id)
    for (let at = 0; at < 4; at++) {
        const slot = life.state.hero.belt[at]
        if (!plan[at] || (slot && slot.id === plan[at])) continue
        act(life, { type: "inv.guertel", at, id: plan[at] })
    }
    for (const one of beltView(life.state).slots) if (one.id && one.n < one.max && one.more > 0) act(life, { type: "inv.guertel", at: one.at, id: one.id })
}

// ---- Contracts

function readBoard(life) {
    for (const card of journalView(life.state).active) if (!card.done && life.state.day - (life.mind.asked[card.id] || life.state.day) > 12 && card.quit) { act(life, card.quit); life.log.dropped.push(card.kind); delete life.mind.asked[card.id] }
    for (let turn = 0; turn < 4; turn++) {
        const v = boardView(life.state)
        if (!v.can) return
        const good = v.series.map(one => one.card).concat(v.offers).filter(one => one && one.accept && (one.danger.id === "passend" || (one.danger.id === "hart" && !life.mind.caution && rand(life, 30))) && one.lv > life.state.hero.level - 6)
        if (!good.length) return
        const before = life.state.quests.active.map(one => one.id)
        act(life, good[0].accept)
        for (const one of life.state.quests.active) if (before.indexOf(one.id) < 0) life.mind.asked[one.id] = life.state.day
    }
}

// ---- Where to

function lootFits(life, id) {
    const text = regionView(life.state, id).loot, story = storyWants(life), want = Object.keys(story.mats).filter(one => (life.state.goods.mats[one] || 0) < story.mats[one])
    return want.filter(one => (region(id).loot.mats[one] || 0) >= 3 || text.indexOf(MATS.filter(each => each.id === one)[0].name) >= 0).length
}
function chooseGoal(life) {
    const hero = life.state.hero, map = mapView(life.state), story = storyView(life.state), active = journalView(life.state).active.filter(one => !one.done), list = [], mind = life.mind, top = human(life).over - mind.caution
    // The story pulls them on as soon as it seems feasible to them. Sometimes they still feel like doing something else
    const pursue = !story.over && !story.ready && story.lv <= hero.level + top && rand(life, human(life).pursue)
    const add = (area, stage, lv, action, value, food, why, kind) => list.push({ area, stage, lv, action, value: value + chanceNoise(life), food, why, kind })
    for (const one of map.regions) {
        if (!one.open) continue
        const v = regionView(life.state, one.id)
        for (const each of v.stages) {
            if (!each.open || !each.go.can) continue
            const off = each.lv - hero.level, key = one.id + each.stage
            let value = -Math.max(0, off - top) * 6 - Math.max(0, -off - 1) * 2.4 - (mind.failed[key] || 0) * 4 - mind.recent.filter(past => past === key).length * 1.5
            if (!v.runs) value += 2
            value += active.filter(card => card.region === one.id && card.stage <= each.stage && !card.place).length * 3 + lootFits(life, one.id) * 3
            if (pursue && story.region === one.id && !story.needsPick) value = 14 - Math.max(0, off - top) * 6 - (mind.failed[key] || 0) * 4
            if (each.boss && !each.boss.beaten && each.boss.lv <= hero.level + 1) value += 1.5
            if (one.id === "grauzone") value += each.stage === v.top ? 3 : 0
            add(v, each.stage, each.lv, each.go.action, value, each.food.need[1], "frei", null)
        }
        for (const each of v.missions) {
            if (!each.go.can) continue
            const card = each.main ? { lv: story.lv, danger: story.danger } : active.filter(one => one.id === each.id)[0]
            if (!card) continue
            const off = card.lv - hero.level, key = "m" + each.id
            if (off > top + 1) continue
            add(v, each.stage, card.lv, each.go.action, (each.main ? (pursue ? 14 : 3) : 5) -Math.max(0, off - top) * 4 - (mind.failed[key] || 0) * 5 - Math.max(0, -off - 5) * 0.8, v.stages[0].food.need[1] + 1, each.main ? "haupt" : "auftrag", key)
        }
        if (v.special && v.special.go.can && v.special.risk.off <= top) add(v, v.special.stage, v.special.lv, v.special.go.action, 6 - Math.max(0, -v.special.risk.off - 1) * 2, v.special.food.need[1], "sonder", null)
    }
    list.sort((a, b) => b.value - a.value || a.lv - b.lv)
    return list[0] || null
}
const chanceNoise = life => pick(life.mind, [0, 0.5, 1, 1.5])

// ---- Base: everything between two expeditions

function atHome(life) {
    collectRewards(life)
    grow(life)
    outfit(life)
    tinker(life)
    fuse(life)
    tinker(life)
    repair(life)
    clearOut(life)
    build(life)
    study(life)
    forge(life)
    craft(life)
    outfit(life)
    tinker(life)
    shop(life)
    collectRewards(life)
    readBoard(life)
    let goal = chooseGoal(life)
    supply(life, goal ? goal.food : 8)
    for (let turn = 0; turn < 3; turn++) {
        const s = heroStats(life.state, { weapons: false }), v = restView(life.state)
        if (life.state.hero.hp >= s.hpMax * human(life).restAt && life.state.hero.rad < 40) break
        if (!v.can) { if (turn === 0 && v.have < v.cost) { fetch(life, "use", "ration", v.cost - v.have, life.state.goods.money); if (restView(life.state).can) continue } break }
        act(life, v.action)
        life.log.rests++
        const need = (goal ? goal.food : 8) + 1 - (life.state.goods.uses.ration || 0)
        if (need > 0) fetch(life, "use", "ration", need, life.state.goods.money)
    }
    if (!goal) goal = chooseGoal(life)
    if (goal) packBelt(life, goal.area)
    // Battered and nothing to rest with: only a short walk, so that a day passes at the base
    life.short = life.state.hero.hp < heroStats(life.state, { weapons: false }).hpMax * 0.45
    return goal
}

// ---- On the way

const share = v => v.hero.hp / v.hero.hpMax
const healsLeft = v => (v.belt || []).filter(one => one.can && /Lebenspunkte/.test(one.effect))
function bossFits(life, v) {
    const goal = storyView(life.state), wanted = !goal.over && goal.region === v.region.id && goal.goals.some(one => /am Ende des Wegs/.test(one.text) && !one.done), row = regionView(life.state, v.region.id).stages.filter(one => one.stage === v.stage)[0]
    if (!row || !row.boss) return false
    const off = row.boss.lv - life.state.hero.level, ready = share(v) >= human(life).bossAt && (healsLeft(v).length || share(v) > 0.85 || v.belt.some(one => /binde|tasche|salbe/.test(one.id || "")))
    // At the start two levels of difference weigh far more than later
    const reach = (life.state.hero.level < 3 ? -9 : life.state.hero.level < 8 ? 1 : 2) + human(life).boss
    return !!ready && (wanted ? off <= Math.max(0, reach) : off <= reach && !life.mind.caution && (!row.boss.beaten || (share(v) > 0.85 && off <= 1 + human(life).boss && life.wantsBoss)))
}
function chooseWay(life, v) {
    const h = share(v), strong = h > 0.72 && life.mind.trips > 2, like = human(life).way, boss = bossFits(life, v), layers = v.map.layers, now = v.map.at ? v.map.at.e + 1 : 0
    const own = kind => kind === "kampf" ? (h > 0.5 && !life.short ? like.kampf : -1.6) : kind === "elite" ? (strong && !life.mind.caution ? like.elite : -2.5) : ["fund", "raetsel", "ereignis", "versteck"].indexOf(kind) >= 0 ? like[kind] : kind === "haendler" ? 0.7 : kind === "rast" ? (h < 0.62 ? 3 : 0.5) : kind === "ziel" ? 1 : kind === "boss" ? (boss ? 3.5 : -6) : 0.6
    const seen = {}
    const value = (e, node) => {
        const key = e + ":" + node.s
        if (seen[key] !== undefined) return seen[key]
        const after = e + 1 < layers.length && e < now + 2 ? layers[e + 1].filter(one => node.next.indexOf(one.s) >= 0).map(one => value(e + 1, one)) : []
        return seen[key] = own(node.kind) - (node.hold ? 2 : 0) + (after.length ? 0.65 * Math.max.apply(null, after) : 0)
    }
    const list = v.next.filter(one => one.can).map(one => ({ one, n: value(now, layers[now].filter(node => node.s === one.to)[0]) + chanceNoise(life) * 0.3 }))
    list.sort((a, b) => b.n - a.n || a.one.to - b.one.to)
    return list.length ? list[0].one.action : null
}
function answerSpot(life, v) {
    const spot = v.spot, h = share(v), sneaky = life.mind.style === "heimlichkeit", list = spot.options.filter(one => one.can), by = id => list.filter(one => one.id === id)[0]
    if (!spot.open) return spot.leave.action
    if (spot.foes.length) {
        const lurk = by("lauern"), around = by("umgehen"), hard = spot.foes.some(one => one.elite) || spot.foes.reduce((n, one) => n + one.n, 0) >= 4
        life.fightElite = spot.foes.some(one => one.elite)
        life.fightBoss = spot.foes.some(one => one.boss)
        life.fightGroup = spot.foes.map(one => one.n + one.id + one.lv + (one.elite ? "E" : "")).join("+") + (spot.ambush === "gegner" ? "!" : "")
        if (around && (h < 0.42 || life.short) && around.chance >= 40) return around.action
        if (around && hard && h < 0.6 && around.chance >= 55) return around.action
        if (around && human(life).around && around.chance >= human(life).around) return around.action
        if (lurk && lurk.chance >= human(life).lurk - (sneaky ? 14 : 0)) return lurk.action
        return (by("kampf") || list[0]).action
    }
    if (spot.puzzle) {
        if (life.solving === undefined) life.solving = rand(life, human(life).solve)
        if (life.solving) return { type: "tour.raetsel", move: solvePuzzle(life.state.trip.spot.puzzle)[0] }
        const force = by("gewalt")
        if (force && (force.chance >= 45 || !spot.leave.can)) return force.action
        if (spot.leave.can) return spot.leave.action
        return { type: "tour.raetsel", move: solvePuzzle(life.state.trip.spot.puzzle)[0] }
    }
    if (spot.kind === "fund") return (h > 0.45 && by("gruendlich") && by("gruendlich").chance >= 55 ? by("gruendlich") : by("rasch")).action
    if (spot.kind === "versteck") { const best = list.sort((a, b) => b.chance - a.chance)[0]; return best && (best.chance >= 35 || best.chance === null) && h > 0.3 ? best.action : spot.leave.action }
    if (spot.kind === "rast") {
        const held = life.state.hero.equip[life.state.hero.active], worn = held ? detailView(life.state, { id: held.id }).item : null
        if (h < 0.5 && by("kochen") && v.food.have > v.left + 1) return by("kochen").action
        if (h < 0.78 && by("schlafen")) return by("schlafen").action
        if (worn && worn.dur < worn.durMax * 0.6 && by("flicken")) return by("flicken").action
        return (by("umsehen") || by("schlafen")).action
    }
    if (spot.kind === "haendler") {
        const useful = list.filter(one => { const ware = spot.wares[Number(one.id.slice(4))]; if (!ware || ware.price > life.state.goods.money * 0.3) return false; return ware.use === "ration" ? v.food.have < v.left + 2 : ware.use ? /binde|tasche|salbe/.test(ware.use) && healsLeft(v).length < 2 : false })[0]
        return useful && !rand(life, 25) ? useful.action : spot.leave.action
    }
    if (spot.kind === "ereignis") {
        if (!list.length) return spot.leave.action
        // What succeeds and promises something. When injured they avoid fights
        const worth = one => (one.chance === null ? 58 : one.chance) + (/Fundst|Bauplan/.test(one.outcome.split("Sonst")[0]) ? 22 : 0) + (/Marken|Rohstoffe|Vorräte|Munition|Erholung/.test(one.outcome.split("Sonst")[0]) ? 10 : 0) - (/ein Kampf/i.test(one.outcome) ? (h < 0.6 ? 30 : 4) : 0) - (/Verletzung/.test(one.outcome) ? 6 : 0) - (one.cost && one.cost.lines && one.cost.lines.length ? 8 : 0) + pick(life.mind, [0, 6, 12, 18])
        const best = list.map(one => ({ one, n: worth(one) })).sort((a, b) => b.n - a.n || a.one.at - b.one.at)[0]
        return best.one.action
    }
    return (list[0] || spot.leave).action
}
function sortLoot(life) {
    for (let turn = 0; turn < 60; turn++) {
        const v = tripView(life.state)
        if (v.phase !== "beute" || !v.loot.items.length) return
        const bag = v.bag, good = v.loot.items.slice().sort((a, b) => (b.better === 1 ? 1 : 0) - (a.better === 1 ? 1 : 0) || b.value / (b.kg + 0.3) - a.value / (a.kg + 0.3) || a.id - b.id)[0], after = good.kgAfter
        if (good.better === 1) life.log.better++
        life.log.seen++
        if (!good.tooHeavy && (after <= bag.carry * LOAD.heavy || good.better === 1)) { act(life, { type: "tour.nehmen", ids: [good.id] }); if (good.better !== 1 && bag.weight + good.kg > bag.carry * 0.7 && good.value < 6 && v.loot.items.length > 1) continue; continue }
        if (good.better === 1) {
            // Make room: the heaviest item of little value has to go
            const own = life.state.trip.own, rows = listView(life.state, { sort: "wert" }).rows.filter(one => own.indexOf(one.id) < 0 && one.better !== 1 && !one.fav && one.kg > 0.4).sort((a, b) => a.value / a.kg - b.value / b.kg || a.id - b.id)
            if (rows.length) { act(life, { type: "tour.zerlegen", id: rows[0].id }); life.log.seen--; life.log.better--; continue }
        }
        act(life, { type: rand(life, 80) ? "tour.zerlegen" : "tour.liegenlassen", id: good.id })
    }
}
// Changing clothes at the find spot can weigh more than the back can carry: then the heaviest item of little value has to go
function lighten(life) {
    for (let turn = 0; turn < 30; turn++) {
        const v = tripView(life.state)
        if (v.phase !== "beute" || v.loot.canGo !== false) return
        const own = life.state.trip.own, spare = listView(life.state, { sort: "wert" }).rows.filter(one => !one.fav && one.kg > 0.4), rows = spare.some(one => own.indexOf(one.id) < 0) ? spare.filter(one => own.indexOf(one.id) < 0) : spare
        if (!rows.length) return
        rows.sort((a, b) => a.value / a.kg - b.value / b.kg || a.id - b.id)
        act(life, { type: "tour.zerlegen", id: rows[0].id })
    }
}
// Items that choose() does not think of: take something before a hard fight
function extraUse(b) {
    if (b.round > 2 || b.units[0].hidden) return null
    const foes = b.units.filter(one => one.side === 1), hard = foes.length > 3 || foes.some(one => one.elite.length) || b.units.some(one => one.side === 1 && one.hpMax > b.units[0].hpMax * 1.6)
    if (!hard) return null
    for (let at = 0; at < b.kit.belt.length; at++) {
        const slot = b.kit.belt[at]
        if (!slot || ["zorn", "adler", "wachmacher", "koeder", "rauch"].indexOf(slot.id) < 0) continue
        const v = useOptions(b, at)
        if (v.reason) continue
        if (v.aim === "selbst") return { type: "mittel", at }
        const h = b.units[0], far = (p, u) => Math.max(Math.abs(p.x - u.x), Math.abs(p.y - u.y)), best = v.targets.map(t => ({ t, n: slot.id === "rauch" ? -far(t, h) : foes.filter(u => far(t, u) <= 2).length - (far(t, h) < 3 ? 2 : 0) })).sort((x, y) => y.n - x.n)[0]
        if (best && (slot.id === "rauch" ? b.round === 1 : best.n > 0)) return { type: "mittel", at, x: best.t.x, y: best.t.y }
    }
    return null
}
function fightMove(life) {
    const b = life.state.battle, h = b.units[0], part = h.hp / h.hpMax
    if (b.turn !== "held") { const step = enemyStep(b); return { type: "tour.gegner", battle: step.battle, items: step.items } }
    if (part < human(life).fleeAt) {
        const foes = b.units.filter(one => one.side === 1), left = foes.reduce((n, one) => n + one.hp / one.hpMax, 0), canHeal = b.kit.belt.some((slot, at) => slot && /binde|tasche|salbe/.test(slot.id) && !useOptions(b, at).reason)
        if (!canHeal && left > 0.9 && !life.mind.stubborn) {
            const v = fleeView(b)
            if (!v.reason) return { type: "tour.zug", action: { type: "flucht" } }
            const way = h.y !== 8 && !/läufst du nicht davon/.test(v.reason) ? moveOptions(b).filter(one => one.y === 8 && one.ap + v.ap <= h.ap && one.danger < 2).sort((x, y) => x.ap - y.ap || x.x - y.x)[0] : null
            if (way) return { type: "tour.zug", action: { type: "zug", x: way.x, y: way.y } }
        }
    }
    const extra = extraUse(b)
    return { type: "tour.zug", action: extra || choose(b, life.mind.style, human(life).mood) }
}
function onTheRoad(life) {
    for (let turn = 0; turn < 6000; turn++) {
        const trip = life.state.trip
        if (!trip) return
        if (trip.phase === "ende") { act(life, tripView(life.state).go.action); return }
        if (trip.phase === "kampf") {
            if (life.state.battle.result) { act(life, { type: "tour.weiter" }); outfitAway(life); continue }
            act(life, fightMove(life))
            continue
        }
        const v = tripView(life.state), h = share(v), heal = healsLeft(v)
        if (trip.phase === "beute") { sortLoot(life); outfitAway(life); lighten(life); act(life, { type: "tour.weiter" }); continue }
        if (h < human(life).healAt && heal.length) { act(life, heal.sort((a, b) => (h < 0.4 ? 1 : -1) * (b.id === "tasche" ? 1 : 0) - (h < 0.4 ? 1 : -1) * (a.id === "tasche" ? 1 : 0) || a.at - b.at)[0].action); continue }
        const jod = v.hero.rad >= 28 ? v.belt.filter(one => one.id === "jod" && one.can)[0] : null
        if (jod) { act(life, jod.action); continue }
        const flick = v.belt.filter(one => one.id === "flick" && one.can)[0], held = life.state.hero.equip[life.state.hero.active]
        if (flick && held && detailView(life.state, { id: held.id }).item.dur < 34) { act(life, flick.action); continue }
        if (trip.phase === "weg") {
            const near = v.next.some(one => one.kind === "rast"), end = v.next.some(one => one.kind === "ziel")
            // Under three stages the trip does not count as a day. Before that they only turn back if it really is no longer possible
            const tired = h < human(life).turnAt || life.short
            if (tired && !near && !(end && h > 0.2) && v.back.can && (v.steps >= DAY_STEPS || (v.steps > 0 && h < 0.1))) { act(life, v.back.action); continue }
            const way = chooseWay(life, v)
            if (!way) throw new Error("No way onward: " + trip.region)
            act(life, way)
            life.solving = undefined
            continue
        }
        const action = answerSpot(life, v)
        life.fightFrom = Math.round(h * 100) / 100
        if (held) life.fightWeapon = held.base
        act(life, action)
        if (v.spot.open && life.state.trip && life.state.trip.phase === "ort" && life.state.trip.spot.fight && life.state.trip.spot.open && action.type === "tour.kampf") throw new Error("Fight does not start")
    }
    throw new Error("Does not get home: " + JSON.stringify(life.state.trip.at) + " " + life.state.trip.phase)
}
function outfitAway(life) {
    const trip = life.state.trip
    if (!trip || trip.phase === "ende" || life.state.battle || !trip.items.length) return
    outfit(life)
    tinker(life)
}

// ---- One round: base, expedition, return home

function newLog(life) {
    const state = life.state
    return {
        n: life.mind.trips + 1, day: state.day, lv: state.hero.level, region: "", stage: 0, tlv: 0, why: "", outcome: "", steps: 0, hp: 0, fights: [], around: 0, puzzles: [], xp: 0, levels: [], chapter: 0, ending: "", depth: 0, stages: [], money: {}, mats: {}, found: {}, better: 0, seen: 0,
        kills: {}, uses: {}, quests: {}, quest: [], dropped: [], built: [], studied: [], changed: [], dressed: 0, made: [], bought: {}, fused: 0, raised: 0, refined: 0, rests: 0, sold: 0, scrapped: 0, start: null, end: null
    }
}
const wealth = state => ({ money: state.goods.money, mats: Math.round(matsWorth(state.goods.mats)), food: state.goods.uses.ration || 0, items: state.stash.items.length, power: [baseView(state).power.used, baseView(state).power.made], rooms: Object.assign({}, state.base.rooms) })
const kitOf = state => { const out = {}; for (const slot of Object.keys(state.hero.equip)) { const one = state.hero.equip[slot]; out[slot] = one ? [one.base, one.lv, one.uq ? 5 : one.rar, one.k === "w" ? Object.keys(one.mods).filter(each => one.mods[each]).length : 0, one.id] : null } return out }
export function playTrip(life, options) {
    life.options = options || {}
    life.log = newLog(life)
    const goal = atHome(life), log = life.log, mind = life.mind
    if (!goal) throw new Error("No destination reachable: " + mapView(life.state).reason)
    life.wantsBoss = rand(life, 45)
    log.region = goal.area.id
    log.stage = goal.stage
    log.tlv = goal.lv
    log.why = goal.why
    log.lv = life.state.hero.level
    log.start = wealth(life.state)
    log.kit = kitOf(life.state)
    act(life, goal.action)
    onTheRoad(life)
    const key = goal.kind || goal.area.id + goal.stage
    mind.trips++
    mind.recent = mind.recent.concat([goal.area.id + goal.stage]).slice(-4)
    if (log.outcome === "niederlage") { mind.failed[key] = (mind.failed[key] || 0) + 1; mind.caution = Math.min(2, mind.caution + 1) }
    else { if (mind.failed[key]) mind.failed[key] = Math.max(0, mind.failed[key] - 0.5); if (log.outcome === "sieg" && mind.caution) mind.caution-- }
    if (life.state.hero.level > log.lv) for (const id of Object.keys(mind.failed)) mind.failed[id] = Math.max(0, mind.failed[id] - 0.5)
    log.end = { lv: life.state.hero.level, chapter: life.state.quests.main.chapter, step: life.state.quests.main.step, ending: life.state.quests.ending, zone: life.state.world.zone || 0, mastery: Object.keys(life.state.hero.mastery).reduce((n, id) => n + life.state.hero.mastery[id], 0), rep: factionsView(life.state).map(one => one.rep), money: life.state.goods.money, mats: Math.round(matsWorth(life.state.goods.mats)) }
    for (const key of ["options", "log", "sawKit", "sawMods", "solving", "short", "wantsBoss"]) delete life[key]
    return log
}
export const RANK_NAMES = REP_RANKS.map(one => one.name)
export const clutter = life => clutterOf(life.state)
