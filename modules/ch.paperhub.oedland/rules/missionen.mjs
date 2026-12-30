// Main story, contracts, reputation. Texts in data/geschichte.mjs, data/auftraege.mjs, data/fraktionen.mjs, numbers in balance/auftrag.mjs.
//
// START      beginQuests(d) creates d.quests, opens the first region and fills the board (needs hero, world, day, seed). After that checkQuests(state) → "" | reason applies
//
// REPUTATION addRep(d, faction, amount, out) changes d.quests.rep including the loss with the rival. repOf(state, faction) → number, repRank(state, faction) → 0 to 5
//
// EXPEDITION missionsFor(state, region) → [{ id, kind, title, region, stage, lv, place, text }]: what can be taken along as trip.mission
//            tripMission(state, id) → null | trip.mission. id: number from quests.active or "haupt" (step of the main story)
//   trip.mission = { id, kind, title, region, stage, lv, place, scene, text,        // stage: at least this danger level (Gray area: depth)
//                    where: "ziel",                                                 // last location of the route, in place of the boss
//                    task: "kampf"|"fund"|"raetsel",                                // what has to be done there
//                    fight: null | { enemies: [{ id, lv, elite }], goal: { kind: "alle"|"halten", rounds, ward, waves } },      // for fund and raetsel: fight first
//                    puzzle: null | "schalter"|"schloss"|"rohre", done: false }
//   Once the location is done, the expedition sets done = true and reports { kind: "auftragsort", mission: id }.
//   Hunts and deliveries need no particular location. They run alongside on every expedition in the named region.
//   From world.regions[id] this domain reads: open, stage (highest open danger level), boss (0 = boss never defeated yet, otherwise the highest level at which it fell)
//
// MESSAGES that onEvent(d, event, out) listens to. It changes only d.quests, d.rng and d.nextId.
//   { kind: "besiegt", enemy, elite, cls, region, stage }    per defeated enemy. elite: yes/no or list of its traits (empty = no) · cls: weapon class of the last hit or null · region, stage otherwise from d.trip
//   { kind: "kampfende", result: "sieg"|"flucht"|"niederlage", rounds, used }    used: number of consumables used
//   { kind: "rast" }                                          rest stop used
//   { kind: "auftragsort", mission }
//   { kind: "heimkehr", region, stage, outcome: "zurueck"|"sieg"|"niederlage", steps, hp: 0–1, mats: { id: n } }    hp before healing, mats: materials brought home
//
// OWN MESSAGES: ansehen { faction, n, value } · rang { faction, rank, up } · auftrag { id, state: "laeuft"|"fertig"|"weg", title } · geschichte { step, state: "fertig" }
//   lohn { id, title, faction, who, reply: [paragraphs], reward: [{ id, text }], item, money } · kapitel { chapter, name } · ende { id, name }. Each with text.
import { chance, clamp, isWhole, nextId, pick, plural, seedFrom, sum, thousands, weighted, whole } from "./kern.mjs"
import { QUEST_AMENDS, QUEST_BOARD, QUEST_EXTRA, QUEST_FIGHT, QUEST_HOLD, QUEST_ITEM, QUEST_KINDS, QUEST_MATS, QUEST_MONEY, QUEST_PREY, QUEST_TIER, REP_LIMIT, REP_RANKS, REP_RIVAL, SERIES_FROM, SERIES_PAY, STORY_PAY } from "./balance/auftrag.mjs"
import { STAGE_MAX } from "./balance/tour.mjs"
import { RISK_WORDS } from "./data/wegtexte.mjs"
import { DAY_STEPS, TRADE } from "./balance/basis.mjs"
import { mat, matWord, use } from "./data/ausruestung.mjs"
import { ammoOf, weapon } from "./data/waffen.mjs"
import { mod } from "./data/module.mjs"
import { RARITIES, affix, unique } from "./data/besonderes.mjs"
import { region as regionOf } from "./data/gebiete.mjs"
import { foe, isBoss } from "./data/gegner.mjs"
import { room, stageOf, storeSize } from "./data/basis.mjs"
import { CHAPTERS, DEEDS, ENDINGS, STEPS, stepsOf } from "./data/geschichte.mjs"
import { EXTRAS, PREY, SERIES, TEMPLATES, WHERE, extraRule, questKind, seriesStep, template } from "./data/auftraege.mjs"
import { FACTIONS, PRIZES, faction as factionOf, person } from "./data/fraktionen.mjs"
import { attach, itemName, makeGear, makeMod, makeWeapon, rollItem, weaponStats } from "./gegenstand.mjs"
import { difficultyOf, gainXp, heroStats, needXp, xpShare } from "./held.mjs"
import { ranksOf } from "./wegkarte.mjs"

const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null
const upper = text => text.charAt(0).toUpperCase() + text.slice(1)
const nice = value => Math.max(5, Math.round(value / 5) * 5)
export const quoted = text => "«" + text.replace(/«/g, "‹").replace(/»/g, "›") + "»"      // Quotation within a quotation: ‹…›
const listed = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " und " + list[list.length - 1]
const busy = state => state.trip ? "Das geht erst, wenn du zurück bist." : ""

// ---- Reputation

export const repOf = (state, id) => state.quests.rep[id] || 0
export function rankAt(value) {
    let at = 0
    for (let i = 1; i < REP_RANKS.length; i++) if (value >= REP_RANKS[i].at) at = i
    return at
}
export const repRank = (state, id) => rankAt(repOf(state, id))

function setRep(d, id, value, out) {
    const before = repOf(d, id), after = clamp(Math.round(value), REP_LIMIT.min, REP_LIMIT.max), n = after - before
    if (!n) return
    d.quests.rep[id] = after
    if (!out) return
    const one = factionOf(id), rank = rankAt(after), old = rankAt(before)
    out.push({ kind: "ansehen", faction: id, n, value: after, text: one.name + (n > 0 ? " +" : " −") + thousands(Math.abs(n)) })
    if (rank !== old) out.push({ kind: "rang", faction: id, rank, up: rank > old, text: one.name + ": Du giltst jetzt als «" + REP_RANKS[rank].name + "». " + one.ranks[rank] })
}
// plain: without consequences with the rival (decisions of the main story name their consequences themselves)
export function addRep(d, id, amount, out, plain) {
    const one = factionOf(id)
    if (!one || !(Math.abs(amount) >= 0.5)) return
    setRep(d, id, repOf(d, id) + amount, out)
    const rival = repOf(d, one.rival)
    if (!plain && amount > 0 && rival > REP_RIVAL.floor) setRep(d, one.rival, Math.max(REP_RIVAL.floor, rival - amount * REP_RIVAL.share), out)
}
const bestFaction = state => { let best = FACTIONS[0].id; for (const one of FACTIONS) if (repOf(state, one.id) > repOf(state, best)) best = one.id; return best }

// ---- Conditions and texts of the story

function holds(state, when) {
    if (!when) return true
    if (when.all) return when.all.every(one => holds(state, one))
    if (when.flag) return state.world.flags[when.flag] === when.is
    if (when.best) return bestFaction(state) === when.best
    if (when.rank) return repRank(state, when.rank) >= when.at
    if (when.top !== undefined) return FACTIONS.some(one => repRank(state, one.id) >= when.top)
    if (when.foe) return FACTIONS.some(one => repRank(state, one.id) === 0)
    if (when.quests) return (state.quests.done[when.quests] || 0) >= when.at
    if (when.ending) return state.quests.ending === when.ending
    return false
}
const choose = (state, value) => { if (!Array.isArray(value)) return value; for (const one of value) if (holds(state, one.if)) return one.is; return null }
const fill = (text, words) => text.replace(/\{([A-Za-zäöü]+)\}/g, (all, key) => words[key] === undefined ? all : String(words[key]))
// String or list of paragraphs with conditions → finished paragraphs
function told(state, value, words) {
    const out = []
    for (const one of value === undefined || value === null ? [] : Array.isArray(value) ? value : [value]) {
        const text = typeof one === "string" ? one : holds(state, one.if) ? one.text : one.else
        const n = typeof one === "string" || !one.if.quests ? 0 : state.quests.done[one.if.quests] || 0
        if (text) out.push(fill(text, Object.assign({ name: state.hero.name, n: thousands(n) }, words || null)))
    }
    return out
}
const personView = id => { const one = person(id); return one ? { id, name: one.name, role: one.role, art: "gesichter/" + id + ".png" } : null }

// ---- Regions

const newRegion = () => ({ open: false, runs: 0, wins: 0, boss: 0, stage: 1, best: 0 })
export function openRegion(d, id) {
    if (!d.world.regions[id]) d.world.regions[id] = newRegion()
    d.world.regions[id].open = true
}
const isOpen = (state, id) => { const one = state.world.regions[id]; return !!(one && one.open) }
const stagesOpen = (state, id) => clamp(state.world.regions[id].stage || 1, 1, STAGE_MAX)

// ---- Rewards

const moneyFor = lv => QUEST_MONEY.base + QUEST_MONEY.perLevel * lv
const rarityName = at => RARITIES[clamp(at, 0, 5)].name
// Experience that a reward really brings now. s: heroStats
const xpNow = (state, xp, lv, s) => xp ? Math.max(1, Math.round(xp * xpShare(state.hero.level, lv) * (1 + (s.all.xp || 0) / 100) * difficultyOf(state).xp)) : 0
// pay: { money, xp, lv, rep: { id: n }, mats, uses, ammo, item: { minRar } | null, prize: faction | null }
function payLines(state, pay, s) {
    const out = [], xp = xpNow(state, pay.xp, pay.lv, s)
    if (pay.money) out.push({ id: "marken", text: thousands(pay.money) + " Marken" })
    if (xp) out.push({ id: "erfahrung", text: thousands(xp) + " Erfahrung" })
    for (const id of Object.keys(pay.rep || {})) out.push({ id: "ruf_" + id, text: (pay.rep[id] > 0 ? "+" : "−") + Math.abs(pay.rep[id]) + " Ruf " + factionOf(id).name })
    if (pay.prize) out.push({ id: "gegenstand", text: quoted(prizeName(pay.prize)) + ", nur hier" })
    if (pay.item) out.push({ id: "gegenstand", text: "Gegenstand ab «" + rarityName(pay.item.minRar) + "»" })
    for (const id of Object.keys(pay.uses || {})) out.push({ id: "mittel_" + id, text: pay.uses[id] + " × " + use(id).name })
    for (const id of Object.keys(pay.ammo || {})) out.push({ id: "munition_" + id, text: pay.ammo[id] + " × " + ammoOf(id).name })
    for (const id of Object.keys(pay.mats || {})) out.push({ id: "rohstoff_" + id, text: pay.mats[id] + " " + matWord(id, pay.mats[id]) })
    return out
}
const roomFor = (state, n) => state.stash.items.length + n > storeSize(state.base) ? "Dein Lager ist voll. Mach zuerst einen Platz frei." : ""
const add = (table, more) => { for (const id of Object.keys(more || {})) table[id] = (table[id] || 0) + more[id] }
// Pays out and returns the received item or null. Modifies hero, stash, goods, quests
function payOut(d, pay, out) {
    let item = null
    if (pay.prize) item = makePrize(d, pay.prize, pay.lv)
    else if (pay.item) item = rollItem(d, { lv: Math.max(pay.lv, Math.min(d.hero.level, pay.lv + 6)), minRar: pay.item.minRar, exact: true })
    if (item) d.stash.items.push(item)
    d.goods.money += pay.money || 0
    add(d.goods.mats, pay.mats)
    add(d.goods.uses, pay.uses)
    add(d.goods.ammo, pay.ammo)
    for (const id of Object.keys(pay.rep || {})) addRep(d, id, pay.rep[id], out, pay.plain)
    if (pay.xp) gainXp(d, pay.xp, out, pay.lv)
    return item
}

// Reward of a series: the unique piece if besonderes.mjs knows it, otherwise a legendary one of the best quality
function prizeName(id) { const prize = PRIZES[id], one = unique(prize.unique.id); return one ? one.name : itemName({ k: prize.made.k, base: prize.made.base, leg: prize.made.leg, uq: null, aff: [] }) }
export function makePrize(d, id, lv) {
    const prize = PRIZES[id], at = Math.max(lv, Math.min(d.hero.level, lv + 12))
    if (unique(prize.unique.id)) return Object.assign(prize.unique.kind === "w" ? makeWeapon(d, { uq: prize.unique.id, lv: at }) : makeGear(d, { uq: prize.unique.id, lv: at }), { fav: true })
    const made = prize.made, best = made.aff.map(one => { const rule = affix(one); return [one, rule.stat === "wear" ? rule.lo : rule.hi] })
    let item = Object.assign(made.k === "w" ? makeWeapon(d, { base: made.base, lv: at, rar: 4 }) : makeGear(d, { base: made.base, lv: at, rar: 4 }), { aff: best, leg: made.leg, fav: true })
    for (const base of made.mods || []) {
        const slot = mod(base).slot, done = item.mods[slot] === null ? attach(item, slot, makeMod(d, { base, q: 5 })) : null
        if (done && !done.error) item = done.weapon
    }
    if (made.k === "w") item = Object.assign({}, item, { rounds: weaponStats(item).mag })
    return item
}

// ---- Main story

const chapterTitle = one => (one.id > 7 ? "Epilog: " : "Kapitel " + one.id + ": ") + one.name
export const storyNow = state => stepsOf(state.quests.main.chapter)[state.quests.main.step] || null
export const isStoryOver = state => !storyNow(state)
function goalOf(state, step) {
    let goal = step.goal
    for (const one of goal.alt || []) if (holds(state, one.if)) goal = Object.assign({}, goal, one.set)
    return goal
}
const whereIn = id => WHERE[id][0]
const whereTo = id => WHERE[id][1]
const preyOf = (id, n) => n === 1 ? foe(id).name : PREY[id][0]
// Progress of a goal: { parts: [{ text, now, of }], done }. Whatever can be read from the state is read from it
const GOALS = {
    besuche: (state, goal, n) => [{ text: (goal.n > 1 ? "Expeditionen " : "Expedition ") + whereTo(goal.region) + ", mindestens " + DAY_STEPS + " Etappen weit", now: n, of: goal.n }],
    besiege: (state, goal, n) => [{ text: preyOf(goal.enemy, goal.n) + " " + whereIn(goal.region), now: n, of: goal.n }],
    boss: (state, goal) => { const one = state.world.regions[goal.region]; return [{ text: foe(goal.enemy).name + " " + whereIn(goal.region) + ", am Ende des Wegs", now: one && one.boss ? 1 : 0, of: 1 }] },
    bringe: (state, goal) => [].concat(Object.keys(goal.mats || {}).map(id => ({ text: mat(id).name, now: state.goods.mats[id] || 0, of: goal.mats[id] })), goal.money ? [{ text: "Marken", now: state.goods.money, of: goal.money }] : []),
    baue: (state, goal) => [{ text: room(goal.room).name + ", Ausbau " + goal.level, now: stageOf(state.base, goal.room), of: goal.level }],
    stufe: (state, goal) => [{ text: "Heldenstufe", now: state.hero.level, of: goal.at }],
    finde: (state, goal, n) => [{ text: quoted(goal.place) + " " + whereIn(goal.region), now: n, of: 1 }],
    ruf: (state, goal) => { const id = goal.faction || bestFaction(state); return [{ text: goal.faction ? "Ruf bei: " + factionOf(id).name : "Ruf bei einer Fraktion (am höchsten: " + factionOf(id).name + ")", now: Math.max(0, repOf(state, id)), of: goal.at }] },
    tiefe: (state, goal) => [{ text: "Tiefe der Grauzone", now: state.world.zone || 0, of: goal.at }],
    frei: () => []
}
function goalState(state, goal, progress) {
    const parts = GOALS[goal.kind](state, goal, progress).map(one => ({ text: one.text, now: Math.min(one.now, one.of), of: one.of, done: one.now >= one.of }))
    return { parts, done: parts.every(one => one.done) }
}
export function storyReady(state) {
    const step = storyNow(state)
    return !!step && goalState(state, goalOf(state, step), state.quests.main.progress).done
}
// Your own ammunition: for the firearm in hand, otherwise for the other one, without either short cartridges
function ownAmmo(state, packs) {
    const equip = state.hero.equip, item = [equip[state.hero.active], equip.prim, equip.sek].filter(one => one && weapon(one.base) && weapon(one.base).ammo)[0], kind = ammoOf(item ? weapon(item.base).ammo : "kurz")
    return { [kind.id]: Math.max(1, Math.round(kind.n * packs)) }
}
function storyPay(state, step, option) {
    const more = step.reward || {}, pay = { money: nice(moneyFor(step.lv) * STORY_PAY.money), xp: Math.round(needXp(step.lv) * (step.goal.kind === "boss" ? STORY_PAY.boss : STORY_PAY.xp)), lv: step.lv, rep: {}, mats: Object.assign({}, more.mats), uses: more.uses, ammo: more.packs ? ownAmmo(state, more.packs) : more.ammo, item: more.item || null, prize: null, plain: true }
    if (option) {
        pay.money += option.money || 0
        pay.rep = option.rep || {}
        add(pay.mats, option.mats)
    }
    return pay
}
// Finish the step: pay for the goal, receive the reward, open the next step
function endStep(d, step, option, out) {
    const goal = goalOf(d, step), pay = storyPay(d, step, option), full = pay.item ? roomFor(d, 1) : "", s = heroStats(d, { weapons: false })
    if (full) return full
    if (goal.kind === "bringe") {
        for (const id of Object.keys(goal.mats)) takeMat(d, id, goal.mats[id])
        d.goods.money -= goal.money || 0
    }
    const lines = payLines(d, pay, s), after = told(d, step.after)
    if (option && option.flag) d.world.flags[option.flag[0]] = option.flag[1]
    const reply = option ? told(d, option.reply) : after, item = payOut(d, pay, out)
    out.push({ kind: "lohn", id: "haupt", step: step.id, title: step.title, faction: null, who: personView(choose(d, step.who)), scene: step.scene, reply, reward: lines, item, money: pay.money, text: quoted(step.title) + " ist erledigt." })
    if (step.choice && step.choice.ending) {
        d.quests.ending = option.id
        out.push({ kind: "ende", id: option.id, name: ENDINGS[option.id].name, text: ENDINGS[option.id].short })
    }
    const main = d.quests.main, last = main.chapter
    main.step++
    if (!stepsOf(main.chapter)[main.step]) { main.chapter++; main.step = 0 }
    main.progress = 0
    main.read = false
    main.done = !storyNow(d)
    beginStep(d)
    if (main.chapter !== last && !main.done) out.push({ kind: "kapitel", chapter: main.chapter, name: CHAPTERS[main.chapter - 1].name, text: chapterTitle(CHAPTERS[main.chapter - 1]) })
    return ""
}
function beginStep(d) {
    const step = storyNow(d)
    if (step) for (const id of step.open || []) openRegion(d, id)
}
function takeMat(d, id, n) {
    const mats = d.goods.mats
    mats[id] = (mats[id] || 0) - n
    if (mats[id] <= 0) delete mats[id]
}

// ---- Generating contracts
// Contract: { id, tpl, series, kind, faction, region, stage, lv, enemy, n, mats, money, item, extra: null|{ id, ok }, since, until, state: "offen"|"laeuft"|"fertig", now, found: { id: n } }

const isHostile = (state, id) => repRank(state, id) === 0
// Regions with danger level that fit the hero level
function places(state) {
    const level = state.hero.level, out = []
    for (const id of Object.keys(state.world.regions)) {
        if (!isOpen(state, id) || !regionOf(id)) continue
        const zone = id === "grauzone", from = zone ? Math.max(1, state.world.zone || 0) : 1, to = zone ? from : stagesOpen(state, id)
        for (let stage = from; stage <= to; stage++) {
            const range = ranksOf(id, stage), gap = level < range[0] ? range[0] - level : level > range[1] ? level - range[1] : 0
            out.push({ id, stage, range, gap, weight: 1 / (1 + QUEST_BOARD.far * gap * gap) })
        }
    }
    const fits = out.filter(one => one.range[0] <= level + 2)
    return fits.length ? fits : out.sort((a, b) => a.gap - b.gap || a.stage - b.stage || (a.id < b.id ? -1 : 1)).slice(0, 1)
}
const preyIn = (region, fams) => regionOf(region).enemies.filter(one => !isBoss(one[0]) && PREY[one[0]] && (!fams || fams.indexOf(foe(one[0]).fam) >= 0))
function makeOffer(d) {
    const spots = places(d), taken = d.quests.board.concat(d.quests.active).map(one => one.tpl), kinds = d.quests.board.map(one => one.kind), homes = d.quests.board.map(one => one.faction)
    if (!spots.length) return null
    const spot = weighted(d, spots, one => one.weight)
    const plan = weighted(d, TEMPLATES, one => {
        if (taken.indexOf(one.id) >= 0 || (one.kind === "jagd" && !preyIn(spot.id, one.prey).length)) return 0
        const again = QUEST_BOARD.sameKind * kinds.filter(kind => kind === one.kind).length + QUEST_BOARD.sameHome * homes.filter(id => id === one.faction).length
        return (isHostile(d, one.faction) ? (one.kind === "sammeln" ? QUEST_BOARD.foe * 7 : 0) : 1) / (1 + again)
    })
    if (!plan) return null
    const lv = clamp(d.hero.level + whole(d, QUEST_BOARD.levels[0], QUEST_BOARD.levels[1]), spot.range[0], spot.range[1]), rate = QUEST_KINDS[plan.kind], tier = QUEST_TIER[spot.id === "grauzone" ? QUEST_TIER.length - 1 : spot.stage - 1]
    const quest = {
        id: nextId(d), tpl: plan.id, series: false, kind: plan.kind, faction: plan.faction, region: spot.id, stage: spot.stage, lv, enemy: null, n: 1, mats: null,
        money: nice(moneyFor(lv) * rate.money * tier * (d.hero.level - lv > QUEST_BOARD.lowBelow ? QUEST_BOARD.low : 1)), item: chance(d, rate.item) ? itemFor(lv) : null, extra: null, since: d.day, until: d.day + QUEST_BOARD.days, state: "offen", now: 0, found: null
    }
    if (plan.kind === "jagd") {
        const list = preyIn(spot.id, plan.prey), total = sum(regionOf(spot.id).enemies, one => one[1]), prey = weighted(d, list, one => one[1])
        quest.enemy = prey[0]
        quest.n = plan.wanted ? 1 : clamp(Math.round(whole(d, QUEST_PREY.count[0], QUEST_PREY.count[1]) * prey[1] / total * QUEST_PREY.scale), QUEST_PREY.min, QUEST_PREY.max)
    }
    if (plan.kind === "sammeln") quest.mats = matsFor(d, spot.id, quest.money * QUEST_MATS.share)
    if (chance(d, QUEST_BOARD.extra)) quest.extra = { id: pick(d, EXTRAS.filter(one => suits(one.id, plan, lv))).id, ok: null }
    return quest
}
function itemFor(lv) { let at = 0; for (const one of QUEST_ITEM) if (lv >= one[0]) at = one[1]; return { minRar: at } }
function matsFor(d, region, worth) {
    const weights = regionOf(region).loot.mats, ids = Object.keys(weights).filter(id => mat(id).value <= worth), out = {}, count = ids.length > 1 && chance(d, QUEST_MATS.two) ? 2 : 1
    if (!ids.length) ids.push(Object.keys(weights).sort((a, b) => mat(a).value - mat(b).value || (a < b ? -1 : 1))[0])
    for (let i = 0; i < count; i++) {
        const id = weighted(d, ids.filter(one => !out[one]), one => weights[one])
        out[id] = clamp(Math.round(worth / count / mat(id).value), 1, QUEST_MATS.max)
    }
    return out
}
// Which additional condition fits which template
function suits(extra, plan, lv) {
    const fight = plan.kind === "jagd" || plan.kind === "erobern" || plan.kind === "schutz"
    if (extra === "elite") return !plan.wanted && plan.kind !== "erobern" && lv >= QUEST_EXTRA.eliteFrom
    if (extra === "nahkampf" || extra === "zuegig") return fight
    if (extra === "zuende") return !plan.task               // special locations are at the end anyway
    return true
}
// Refresh the board: expired entries go, at least fresh offers are new
export function refreshBoard(d) {
    const quests = d.quests
    quests.board = quests.board.filter(one => one.until > d.day && isOpen(d, one.region) && (!isHostile(d, one.faction) || one.kind === "sammeln"))
    while (quests.board.length > QUEST_BOARD.size - QUEST_BOARD.fresh) quests.board.shift()
    while (quests.board.length < QUEST_BOARD.size) {
        const quest = makeOffer(d)
        if (!quest) break
        quests.board.push(quest)
    }
    quests.day = d.day
}

// What counts for the additional conditions on the current expedition
const newRun = () => ({ fights: 0, elite: 0, nah: 0, rounds: 0, used: 0, rest: 0, done: [] })
export const newQuests = () => ({ main: { chapter: 1, step: 0, progress: 0, done: false, read: false }, active: [], board: [], done: {}, rep: FACTIONS.reduce((out, one) => { out[one.id] = 0; return out }, {}), ending: null, day: 0, run: newRun() })
export function beginQuests(d) {
    d.quests = newQuests()
    beginStep(d)
    refreshBoard(d)
}

// ---- Fixed series

export const seriesAt = (state, id) => state.quests.done["reihe_" + id] || 0
function seriesQuest(d, id, step) {
    const goalMats = step.kind === "sammeln" ? step.mats : null
    return {
        id, tpl: step.id, series: true, kind: step.kind, faction: seriesStep(step.id).faction, region: step.region, stage: 1, lv: step.lv, enemy: null, n: 1, mats: goalMats ? Object.assign({}, goalMats) : null,
        money: nice(moneyFor(step.lv) * SERIES_PAY.money), item: seriesStep(step.id).at < SERIES_PAY.minRar.length ? { minRar: SERIES_PAY.minRar[seriesStep(step.id).at] } : null, extra: null, since: d.day, until: 0, state: "offen", now: 0, found: null
    }
}
// Next contract of a faction's series: { step, at, reason }. reason empty = can be accepted
function seriesNext(state, id) {
    const at = seriesAt(state, id), step = SERIES[id].steps[at] || null
    if (!step) return { step: null, at, reason: "" }
    if (state.quests.active.some(one => one.tpl === step.id)) return { step, at, reason: "Dieser Auftrag läuft bereits." }
    const missing = SERIES_FROM[at] - repOf(state, id)
    return { step, at, reason: missing > 0 ? "Dafür fehlen " + thousands(missing) + " Ruf bei der Fraktion." : !isOpen(state, step.region) ? regionOf(step.region).name + " steht noch nicht auf deiner Karte." : "" }
}

// ---- Texts and reward of a contract

const planOf = quest => quest.series ? seriesStep(quest.tpl).step : template(quest.tpl)
const sceneOf = quest => planOf(quest).scene || factionOf(quest.faction).scene
const placeOf = quest => { const plan = planOf(quest); return plan.place ? plan : null }
function wordsOf(state, quest) {
    const prey = quest.enemy ? PREY[quest.enemy] : null, where = WHERE[quest.region]
    return {
        name: state.hero.name, n: quest.n, gegner: prey ? prey[0] : "", gegnern: prey ? prey[1] : "", ziel: prey ? prey[2] : "", in: where[0], In: upper(where[0]), nach: where[1],
        ware: quest.mats ? listed(Object.keys(quest.mats).map(id => thousands(quest.mats[id]) + " " + matWord(id, quest.mats[id]))) : ""
    }
}
const titleOf = (state, quest) => fill(planOf(quest).title, wordsOf(state, quest))
const extraText = extra => { const rule = extraRule(extra.id); return fill(rule.text, { at: QUEST_EXTRA[extra.id] }) }
function questPay(state, quest, bonus) {
    const rate = QUEST_KINDS[quest.kind], at = quest.series ? seriesStep(quest.tpl).at : 0, share = bonus ? QUEST_EXTRA.share : 0, rep = {}
    rep[quest.faction] = quest.series ? SERIES_PAY.rep[at] : Math.round(rate.rep * (isHostile(state, quest.faction) ? QUEST_AMENDS : 1)) + (bonus ? QUEST_EXTRA.rep : 0)
    return { money: nice(quest.money * (1 + share)), xp: Math.round(needXp(quest.lv) * (quest.series ? SERIES_PAY.xp : rate.xp) * (1 + share)), lv: quest.lv, rep, item: quest.item, prize: quest.series && at === SERIES[quest.faction].steps.length - 1 ? quest.faction : null }
}
const STAGE_SIGN = ["I", "II", "III"]
function questGoal(state, quest) {
    if (quest.kind === "sammeln") return Object.keys(quest.mats).map(id => ({ text: mat(id).name, now: Math.min(quest.mats[id], quest.found ? quest.found[id] || 0 : 0), of: quest.mats[id] }))
    if (!placeOf(quest)) return [{ text: preyOf(quest.enemy, quest.n) + " " + whereIn(quest.region) + (quest.stage > 1 && quest.region !== "grauzone" ? ", Gefahrenstufe " + STAGE_SIGN[quest.stage - 1] : ""), now: quest.now, of: quest.n }]
    return [{ text: quoted(fill(placeOf(quest).place, wordsOf(state, quest))) + " " + whereIn(quest.region), now: quest.now, of: 1 }]
}

// ---- On the expedition

const seeded = (state, quest) => ({ rng: seedFrom(state.seed || 0, "auftrag:" + quest.id + ":" + quest.tpl) })
// Enemies up to the total threat. lead: first, named enemy
function crew(d, quest, budget, elite, lead) {
    const list = regionOf(quest.region).enemies.filter(one => !isBoss(one[0])), out = [], many = {}
    let left = budget * (quest.lv < 4 ? QUEST_FIGHT.early : 1 + QUEST_FIGHT.perLevel * quest.lv)
    const push = (id, strong) => { out.push({ id, lv: quest.lv, elite: strong }); many[id] = (many[id] || 0) + 1; left -= foe(id).threat * (strong ? QUEST_FIGHT.elite : 1) }
    if (lead) { push(lead, true); left = budget }
    while (out.length < QUEST_FIGHT.most && (left > 0.5 || out.length < 2)) {
        const next = weighted(d, list, one => (many[one[0]] || 0) < QUEST_FIGHT.same && (foe(one[0]).threat <= left + 0.5 || out.length < 2) ? one[1] : 0)
        if (!next) break
        push(next[0], elite && !lead && !out.length)
    }
    return out
}
function questFight(state, quest) {
    const plan = placeOf(quest), d = seeded(state, quest), goal = quest.kind === "schutz" ? { kind: "halten", rounds: whole(d, QUEST_HOLD[0], QUEST_HOLD[1]), ward: plan.ward || "wagen" } : Object.assign({ kind: "alle", rounds: 0 }, quest.kind === "erobern" ? { waves: true } : null)
    if (plan.fight) return { enemies: plan.fight.map(one => ({ id: one.id, lv: quest.lv, elite: !!one.elite })), goal }
    if ((plan.task || "kampf") !== "kampf" && !plan.guard) return null
    return { enemies: crew(d, quest, QUEST_FIGHT[quest.kind], quest.kind === "erobern", quest.enemy), goal }
}
export function tripMission(state, id) {
    if (id === "haupt") {
        const step = storyNow(state), goal = step ? goalOf(state, step) : null
        if (!goal || goal.kind !== "finde" || state.quests.main.progress >= 1) return null
        const fight = goal.fight && goal.fight[0].is ? choose(state, goal.fight) : goal.fight || null
        return {
            id: "haupt", kind: "haupt", title: step.title, region: goal.region, stage: 1, lv: step.lv, place: goal.place, scene: goal.scene, text: told(state, goal.say).join(" "), where: "ziel", task: goal.task,
            fight: fight ? { enemies: fight.map(one => ({ id: one.id, lv: step.lv, elite: !!one.elite })), goal: { kind: "alle", rounds: 0 } } : null, puzzle: goal.puzzle || null, done: false
        }
    }
    const quest = state.quests.active.filter(one => one.id === id)[0], plan = quest && quest.state === "laeuft" ? placeOf(quest) : null
    if (!plan) return null
    const words = wordsOf(state, quest)
    return {
        id: quest.id, kind: quest.kind, title: fill(plan.title, words), region: quest.region, stage: quest.stage, lv: quest.lv, place: fill(plan.place, words), scene: plan.scene, text: fill(plan.say, words), where: "ziel", task: plan.task || "kampf",
        fight: questFight(state, quest), puzzle: plan.puzzle || null, done: false
    }
}
export function missionsFor(state, region) {
    return ["haupt"].concat(state.quests.active.map(one => one.id)).map(id => tripMission(state, id)).filter(one => one && one.region === region)
        .map(one => ({ id: one.id, kind: one.kind, title: one.title, region: one.region, stage: one.stage, lv: one.lv, place: one.place, text: one.text }))
}

// ---- Evaluating messages

function reach(d, quest, out) {
    quest.state = "fertig"
    d.quests.run.done.push(quest.id)
    if (quest.extra && quest.extra.id === "rasch") quest.extra.ok = d.day <= quest.since + QUEST_EXTRA.rasch
    const title = titleOf(d, quest)
    out.push({ kind: "auftrag", id: quest.id, state: "fertig", title, text: quoted(title) + " ist erledigt. Der Lohn wartet im Journal." })
}
function advanceMain(d, n, of, out) {
    const main = d.quests.main
    if (main.progress >= of) return
    main.progress = Math.min(of, main.progress + n)
    if (main.progress >= of) out.push({ kind: "geschichte", step: storyNow(d).id, state: "fertig", text: quoted(storyNow(d).title) + ": Ziel erreicht. Weiter geht es im Journal." })
}
const mainGoal = (d, kind) => { const step = storyNow(d), goal = step ? goalOf(d, step) : null; return goal && goal.kind === kind ? goal : null }
// Conditions that can only be judged after the return home
const EXTRA_MET = {
    ohnemittel: run => run.fights > 0 && run.used === 0, leben: (run, trip) => trip.hp * 100 >= QUEST_EXTRA.leben, zuende: (run, trip) => trip.outcome === "sieg", elite: run => run.elite > 0,
    nahkampf: run => run.nah >= QUEST_EXTRA.nahkampf, zuegig: run => run.fights > 0 && run.rounds <= QUEST_EXTRA.zuegig, ohnerast: run => run.rest === 0
}
export const isElite = value => Array.isArray(value) ? value.length > 0 : !!value
const LISTEN = {
    besiegt(d, event, out) {
        const run = d.quests.run, region = event.region || (d.trip ? d.trip.region : null), stage = event.stage || (d.trip ? d.trip.stage : 1) || 1, goal = mainGoal(d, "besiege")
        if (isElite(event.elite)) run.elite++
        if (event.cls === "nah") run.nah++
        if (goal && goal.enemy === event.enemy && goal.region === region) advanceMain(d, 1, goal.n, out)
        for (const quest of d.quests.active) {
            if (quest.state !== "laeuft" || quest.kind !== "jagd" || placeOf(quest) || quest.enemy !== event.enemy || quest.region !== region || stage < quest.stage) continue
            quest.now++
            if (quest.now >= quest.n) reach(d, quest, out)
        }
    },
    kampfende(d, event) {
        const run = d.quests.run
        run.fights++
        run.rounds = Math.max(run.rounds, event.rounds || 0)
        run.used += event.used || 0
    },
    rast(d) { d.quests.run.rest++ },
    auftragsort(d, event, out) {
        if (event.mission === "haupt") { if (mainGoal(d, "finde")) advanceMain(d, 1, 1, out); return }
        const quest = d.quests.active.filter(one => one.id === event.mission)[0]
        if (!quest || quest.state !== "laeuft" || !placeOf(quest)) return
        quest.now = 1
        reach(d, quest, out)
    },
    heimkehr(d, event, out) {
        const lost = event.outcome === "niederlage", far = (event.steps || 0) >= DAY_STEPS, goal = mainGoal(d, "besuche"), run = d.quests.run
        if (goal && goal.region === event.region && far && !lost) advanceMain(d, 1, goal.n, out)
        for (const quest of d.quests.active) {
            if (quest.state !== "laeuft" || quest.kind !== "sammeln") continue
            for (const id of Object.keys(quest.mats)) quest.found[id] = Math.min(quest.mats[id], (quest.found[id] || 0) + (event.mats && event.mats[id] || 0))
            if (Object.keys(quest.mats).every(id => quest.found[id] >= quest.mats[id])) reach(d, quest, out)
        }
        for (const quest of d.quests.active) {
            if (run.done.indexOf(quest.id) < 0 || !quest.extra || quest.extra.id === "rasch") continue
            quest.extra.ok = !lost && EXTRA_MET[quest.extra.id](run, event)
            if (quest.extra.ok) out.push({ kind: "auftrag", id: quest.id, state: "zusatz", title: titleOf(d, quest), text: "Zusatzbedingung erfüllt: " + quoted(titleOf(d, quest)) + " bringt mehr." })
        }
        d.quests.run = newRun()
        if (far) refreshBoard(d)
    }
}
export const hears = kind => own(LISTEN, kind) !== null
export function onEvent(d, event, out) {
    const run = own(LISTEN, event.kind)
    if (run) run(d, event, out)
}

// ---- Actions

const findQuest = (list, id) => list.filter(one => one.id === id)[0] || null
const REWARD_PARTS = ["hero", "stash", "goods", "world", "quests"]
export const ACTIONS = {
    "mission.annehmen": { parts: ["quests"], run(d, action, out) {
        const quests = d.quests, serial = seriesStep(action.id), next = serial ? seriesNext(d, serial.faction) : null
        if (busy(d)) return busy(d)
        if (quests.active.length >= QUEST_BOARD.active) return "Du hast schon " + QUEST_BOARD.active + " Aufträge. Bring zuerst einen zu Ende."
        if (serial && (!next.step || next.step.id !== action.id)) return "Dieser Auftrag ist gerade nicht zu haben."
        if (serial && next.reason) return next.reason
        const quest = serial ? seriesQuest(d, nextId(d), next.step) : findQuest(quests.board, action.id)
        if (!quest) return "Dieses Angebot hängt nicht mehr am Brett."
        quests.board = quests.board.filter(one => one !== quest)
        Object.assign(quest, { state: "laeuft", since: d.day, until: 0, found: quest.kind === "sammeln" ? {} : null })
        quests.active.push(quest)
        out.push({ kind: "auftrag", id: quest.id, state: "laeuft", title: titleOf(d, quest), text: quoted(titleOf(d, quest)) + " angenommen." })
    } },
    "mission.abgeben": { parts: REWARD_PARTS, run(d, action, out) {
        if (busy(d)) return busy(d)
        if (action.id === "haupt") {
            const step = storyNow(d)
            if (!step) return "Hier gibt es nichts mehr abzugeben."
            if (step.choice) return "Hier musst du dich zuerst entscheiden."
            return storyReady(d) ? endStep(d, step, null, out) || undefined : missingText(d)
        }
        const quest = findQuest(d.quests.active, action.id)
        if (!quest) return "Diesen Auftrag hast du nicht."
        if (quest.state !== "fertig") return "Das Ziel ist noch nicht erreicht."
        const pay = questPay(d, quest, !!quest.extra && quest.extra.ok === true), full = pay.item || pay.prize ? roomFor(d, 1) : ""
        if (full) return full
        for (const id of Object.keys(quest.mats || {})) {
            const have = d.goods.mats[id] || 0
            if (have < quest.mats[id]) return "Es fehlen " + thousands(quest.mats[id] - have) + " " + matWord(id, quest.mats[id] - have) + ". Du hattest sie schon."
        }
        for (const id of Object.keys(quest.mats || {})) takeMat(d, id, quest.mats[id])
        const words = wordsOf(d, quest), plan = planOf(quest), lines = payLines(d, pay, heroStats(d, { weapons: false })), done = d.quests.done
        d.quests.active = d.quests.active.filter(one => one !== quest)
        done[quest.kind] = (done[quest.kind] || 0) + 1
        if (quest.series) done["reihe_" + quest.faction] = seriesAt(d, quest.faction) + 1
        const item = payOut(d, pay, out)
        out.push({ kind: "lohn", id: quest.id, step: quest.tpl, title: fill(plan.title, words), faction: quest.faction, who: personView(plan.who), scene: sceneOf(quest), reply: [fill(plan.done, words)], reward: lines, item, money: pay.money, text: quoted(fill(plan.title, words)) + " ist abgeschlossen." })
    } },
    "mission.aufgeben": { parts: ["quests"], run(d, action, out) {
        if (busy(d)) return busy(d)
        const quest = findQuest(d.quests.active, action.id)
        if (!quest) return "Diesen Auftrag hast du nicht."
        d.quests.active = d.quests.active.filter(one => one !== quest)
        out.push({ kind: "auftrag", id: quest.id, state: "weg", title: titleOf(d, quest), text: quoted(titleOf(d, quest)) + " aufgegeben." })
        addRep(d, quest.faction, -QUEST_BOARD.quit, out)
    } },
    "mission.wahl": { parts: REWARD_PARTS, run(d, action, out) {
        if (busy(d)) return busy(d)
        const step = storyNow(d), option = step && step.choice ? step.choice.options.filter(one => one.id === action.option)[0] : null
        if (!step || !step.choice) return "Hier gibt es gerade nichts zu entscheiden."
        if (!storyReady(d)) return missingText(d)
        return option ? endStep(d, step, option, out) || undefined : "Diese Möglichkeit gibt es nicht."
    } },
    "mission.lesen": { parts: ["quests"], run(d) { d.quests.main.read = true } }
}
function missingText(state) {
    const open = goalState(state, goalOf(state, storyNow(state)), state.quests.main.progress).parts.filter(one => !one.done)[0]
    return "Noch nicht so weit. " + open.text + ": " + thousands(open.now) + " von " + thousands(open.of) + "."
}

// ---- Views

const goalView = parts => parts.map(one => ({ text: one.text, now: one.now, of: one.of, done: one.now >= one.of, count: one.of > 1 ? thousands(one.now) + " von " + thousands(one.of) : one.now >= one.of ? "erledigt" : "offen" }))
// The same words as on the map: { id, text }
const dangerOf = (state, lv) => { const gap = lv - state.hero.level; return { id: gap >= 4 ? "schwer" : gap >= 2 ? "hart" : gap <= -8 ? "leicht" : "passend", text: RISK_WORDS.filter(one => gap <= one[0])[0][1] } }
// How strong you should be for a step of the story. If it leads into a region, that region's range applies, as on the map
function storyLevel(state, step, goal) {
    const deep = goal.kind === "tiefe", id = deep ? "grauzone" : goal.region, span = id ? ranksOf(id, deep ? goal.at : 1) : null
    return span ? { level: "Stufe " + span[0] + (span[1] > span[0] ? " bis " + span[1] : ""), danger: dangerOf(state, clamp(state.hero.level, span[0], span[1])) } : { level: "Ungefähr Stufe " + step.lv, danger: dangerOf(state, step.lv) }
}
function questCard(state, quest, s) {
    const plan = planOf(quest), words = wordsOf(state, quest), kind = questKind(quest.kind), home = factionOf(quest.faction), goals = goalView(questGoal(state, quest)), extra = quest.extra, met = !!extra && extra.ok === true
    const stage = quest.region === "grauzone" ? "Tiefe " + quest.stage : quest.stage > 1 ? "Gefahrenstufe " + STAGE_SIGN[quest.stage - 1] : ""
    const pay = questPay(state, quest, met), more = extra && !met ? questPay(state, quest, true) : null, ready = quest.state === "fertig", away = busy(state)
    return {
        id: quest.series && quest.state === "offen" ? quest.tpl : quest.id, kind: quest.kind, kindName: kind.name, sign: kind.sign, verb: kind.verb, series: quest.series ? SERIES[quest.faction].name + ", " + (seriesStep(quest.tpl).at + 1) + " von " + SERIES[quest.faction].steps.length : "",
        faction: { id: home.id, name: home.name, sign: home.sign, colour: home.colour }, who: personView(plan.who), title: fill(plan.title, words), text: fill(plan.text, words), scene: sceneOf(quest),
        region: quest.region, stage: quest.stage, where: regionOf(quest.region).name + (stage ? ", " + stage : ""), lv: quest.lv, level: "Stufe " + quest.lv, danger: dangerOf(state, quest.lv),
        goals, done: ready, place: placeOf(quest) ? fill(placeOf(quest).place, words) : "", hint: quest.state === "fertig" ? "" : quest.mats ? "Es zählt, was du nach der Annahme von Expeditionen heimbringst. Bei der Abgabe gibst du es her." : placeOf(quest) ? "Wähle den Auftrag beim Aufbruch " + whereTo(quest.region) + ". Der Ort liegt am Ende des Wegs." : "Zählt auf jeder Expedition " + whereIn(quest.region) + ".",
        extra: extra ? { text: extraText(extra), state: extra.ok === null ? "offen" : extra.ok ? "erfuellt" : "verfehlt", bonus: "+" + Math.round(QUEST_EXTRA.share * 100) + " % Marken und Erfahrung, +" + QUEST_EXTRA.rep + " Ruf" } : null,
        reward: payLines(state, pay, s), bonusMoney: more ? more.money - pay.money : 0, amends: isHostile(state, quest.faction) ? "Wiedergutmachung: Dieser Auftrag bringt mehr Ruf als üblich." : "",
        left: quest.state !== "offen" || quest.series ? "" : quest.until - state.day <= 1 ? "Nur noch heute" : "Noch " + plural(quest.until - state.day, "Tag", "Tage"),
        accept: quest.state === "offen" ? { type: "mission.annehmen", id: quest.series ? quest.tpl : quest.id } : null,
        turnIn: ready ? { type: "mission.abgeben", id: quest.id } : null, turnInReason: ready ? away || (pay.item || pay.prize ? roomFor(state, 1) : "") || shortMats(state, quest) : "",
        quit: quest.state === "offen" ? null : { type: "mission.aufgeben", id: quest.id }, quitText: "Aufgeben kostet " + QUEST_BOARD.quit + " Ruf bei " + home.name + "."
    }
}
function shortMats(state, quest) { for (const id of Object.keys(quest.mats || {})) { const gap = quest.mats[id] - (state.goods.mats[id] || 0); if (gap > 0) return "Es fehlen " + thousands(gap) + " " + matWord(id, gap) + "." } return "" }

export function boardView(state) {
    const s = heroStats(state, { weapons: false }), running = state.quests.active.length, full = running >= QUEST_BOARD.active, away = busy(state)
    return {
        day: state.day, running, most: QUEST_BOARD.active, can: !full && !away, reason: away || (full ? "Du hast schon " + QUEST_BOARD.active + " Aufträge." : ""),
        offers: state.quests.board.map(one => questCard(state, one, s)),
        series: FACTIONS.map(one => {
            const next = seriesNext(state, one.id), line = SERIES[one.id]
            return {
                faction: one.id, name: line.name, text: line.text, at: next.at, of: line.steps.length, over: !next.step, next: next.step ? next.step.title : "", from: next.step ? SERIES_FROM[next.at] : 0, reason: next.step ? next.reason || (full ? "Du hast schon " + QUEST_BOARD.active + " Aufträge." : "") : "Diese Reihe ist abgeschlossen.",
                card: next.step && !next.reason ? questCard(state, seriesQuest(state, 0, next.step), s) : null, prize: prizeName(one.id), prizeText: next.step ? "Der letzte Auftrag bringt " + quoted(prizeName(one.id)) + "." : quoted(prizeName(one.id)) + " gehört dir."
            }
        }),
        empty: state.quests.board.length ? "" : "Das Brett ist leer bis auf vier rostige Nägel. Nach der nächsten Expedition hängt hier wieder etwas.",
        note: "Neue Angebote gibt es nach jeder Expedition von mindestens " + DAY_STEPS + " Etappen."
    }
}

function choiceView(state, step, ready, s) {
    return {
        ask: step.choice.ask, ending: !!step.choice.ending,
        options: step.choice.options.map(one => ({ id: one.id, text: one.text, hint: one.hint, effects: Object.keys(one.rep || {}).map(id => factionOf(id).name + (one.rep[id] > 0 ? " +" : " −") + Math.abs(one.rep[id])).concat(one.money ? ["+" + thousands(one.money) + " Marken"] : [], Object.keys(one.mats || {}).map(id => "+" + one.mats[id] + " " + matWord(id, one.mats[id]))), action: { type: "mission.wahl", option: one.id }, can: ready && !busy(state) }))
    }
}
export function storyView(state) {
    const step = storyNow(state), main = state.quests.main
    if (!step) {
        return {
            over: true, id: "", chapter: null, at: 0, of: 0, title: "Alles erzählt", who: null, scene: "haus", text: ["Das Funkgerät steht auf seinem Platz. Was jetzt noch kommt, kommt ohne Kapitelnummer."], hint: "", lv: 0, level: "", danger: null,
            region: null, where: "", needsPick: false, goals: [], ready: false, after: [], choice: null, action: null, can: false, reason: "", reward: [], read: true
        }
    }
    const goal = goalOf(state, step), stand = goalState(state, goal, main.progress), chapter = CHAPTERS[step.chapter - 1], steps = stepsOf(step.chapter), s = heroStats(state, { weapons: false }), pay = storyPay(state, step, null), full = pay.item ? roomFor(state, 1) : "", rank = storyLevel(state, step, goal)
    return {
        over: false, id: step.id, chapter: { id: chapter.id, name: chapter.name, text: chapter.text, title: chapterTitle(chapter) }, at: main.step + 1, of: steps.length,
        title: step.title, who: personView(choose(state, step.who)), scene: step.scene, text: told(state, step.text), hint: told(state, step.hint).join(" "), lv: step.lv, level: rank.level, danger: rank.danger,
        region: goal.region || null, where: goal.region ? regionOf(goal.region).name : "", needsPick: goal.kind === "finde", goals: goalView(stand.parts), ready: stand.done, after: stand.done ? (main.read ? [] : told(state, step.text)).concat(told(state, step.after)) : [],
        choice: step.choice ? choiceView(state, step, stand.done, s) : null, action: step.choice ? null : { type: "mission.abgeben", id: "haupt" }, can: stand.done && !busy(state) && !full, reason: !stand.done ? "" : busy(state) || full, reward: payLines(state, pay, s), read: main.read
    }
}
// One line for the base: the next step
export function nextView(state) {
    const story = storyView(state), ready = state.quests.active.filter(one => one.state === "fertig").length
    return { title: story.title, chapter: story.chapter ? story.chapter.title : "", hint: story.over ? "" : story.ready ? (story.choice ? "Eine Entscheidung wartet." : "Erledigt. Hol dir den Lohn im Journal.") : story.hint, ready: story.ready, fresh: !story.over && !story.read, region: story.region || null, waiting: ready, waitingText: ready ? plural(ready, "Auftrag ist", "Aufträge sind") + " fertig" : "" }
}
// All completed steps to read again, with the decisions made
export function pastView(state) {
    const main = state.quests.main, out = []
    for (const step of STEPS) {
        if (step.chapter > main.chapter || (step.chapter === main.chapter && stepsOf(step.chapter).indexOf(step) >= main.step)) break
        const option = !step.choice ? null : step.choice.options.filter(one => step.choice.ending ? one.id === state.quests.ending : state.world.flags[one.flag[0]] === one.flag[1])[0] || null
        out.push({ id: step.id, chapter: step.chapter, chapterName: CHAPTERS[step.chapter - 1].name, title: step.title, who: personView(choose(state, step.who)), scene: step.scene, text: told(state, step.text), after: told(state, step.after), choice: option ? option.text : "", reply: option ? told(state, option.reply) : [] })
    }
    return out
}
// The four factions: reputation, rank, what it brings, what it costs with the rival
export function factionsView(state) {
    return FACTIONS.map(one => {
        const value = repOf(state, one.id), rank = rankAt(value), next = REP_RANKS[rank + 1] || null, from = rank ? Math.max(0, REP_RANKS[rank].at) : REP_LIMIT.min, rival = factionOf(one.rival), price = TRADE.rankPrice[rank], series = seriesNext(state, one.id)
        const effects = [rank === 0 ? "Handelt nicht mit dir. Am Brett nimmt man nur noch Lieferungen an." : price ? "Preise " + price + " % besser" : "Übliche Preise"]
        if (TRADE.rankStock[rank]) effects.push("+" + TRADE.rankStock[rank] + " Ware im Angebot")
        effects.push(rank >= TRADE.exclusive ? "Exklusive Ware liegt für dich bereit" : "Exklusive Ware ab «" + REP_RANKS[TRADE.exclusive].name + "»")
        return {
            id: one.id, name: one.name, sign: one.sign, colour: one.colour, text: one.text, want: one.want, people: [personView(one.head), personView(one.face)], rep: value, repText: thousands(value), rank, rankName: REP_RANKS[rank].name, line: one.ranks[rank],
            next: next ? { name: REP_RANKS[rank + 1].name, at: next.at, missing: next.at - value, text: "Noch " + thousands(next.at - value) + " Ruf bis «" + next.name + "»" } : null, share: next ? clamp((value - from) / (next.at - from), 0, 1) : 1, hostile: rank === 0, effects,
            rival: { id: rival.id, name: rival.name, text: "Von jedem Ruf hier verlierst du " + Math.round(REP_RIVAL.share * 100) + " % " + rival.by + "." }, series: { name: SERIES[one.id].name, at: series.at, of: SERIES[one.id].steps.length }
        }
    })
}
export function journalView(state) {
    const s = heroStats(state, { weapons: false }), done = state.quests.done
    return {
        story: storyView(state), active: state.quests.active.map(one => questCard(state, one, s)), most: QUEST_BOARD.active, past: pastView(state).map(one => ({ id: one.id, chapter: one.chapter, title: one.title })), factions: factionsView(state), ending: state.quests.ending ? { id: state.quests.ending, name: ENDINGS[state.quests.ending].name } : null,
        done: Object.keys(QUEST_KINDS).map(id => ({ id, name: questKind(id).name, n: done[id] || 0 })), empty: state.quests.active.length ? "" : "Niemand wartet auf dich. Das Brett hängt voller Leute, die das ändern möchten."
    }
}
export function endingView(state) {
    const end = own(ENDINGS, state.quests.ending || "")
    if (!end) return null
    return { id: state.quests.ending, name: end.name, scene: end.scene, short: end.short, text: told(state, end.text), deeds: told(state, DEEDS), close: told(state, end.close).join(" "), name2: state.hero.name, level: state.hero.level, day: state.day }
}

// ---- Check on loading: "" or reason

export function checkQuests(state) {
    const quests = state.quests
    if (!quests || typeof quests !== "object" || !quests.main || !Array.isArray(quests.active) || !Array.isArray(quests.board) || !quests.done || !quests.rep || !quests.run) return "Aufträge fehlen"
    const main = quests.main
    if (!isWhole(main.chapter, 1, CHAPTERS.length + 1) || !isWhole(main.step, 0, 99) || !isWhole(main.progress, 0, 999) || main.done !== !storyNow(state) || (main.done && main.chapter !== CHAPTERS.length + 1)) return "Hauptgeschichte unlesbar"
    if (quests.ending !== null && !own(ENDINGS, quests.ending)) return "Unbekanntes Ende"
    for (const one of FACTIONS) if (!isWhole(quests.rep[one.id], REP_LIMIT.min, REP_LIMIT.max)) return "Ruf ausserhalb der Grenzen"
    for (const id of Object.keys(quests.done)) if (!isWhole(quests.done[id], 0, 1e6)) return "Zähler unlesbar"
    if (quests.active.length > QUEST_BOARD.active || quests.board.length > QUEST_BOARD.size) return "Zu viele Aufträge"
    for (const one of quests.active.concat(quests.board)) if (!knownQuest(one)) return "Unbekannter Auftrag"
    const run = quests.run
    return ["fights", "elite", "nah", "rounds", "used", "rest"].every(id => isWhole(run[id], 0, 1e6)) && Array.isArray(run.done) ? "" : "Expedition der Aufträge unlesbar"
}
function knownQuest(one) {
    const serial = one && one.series ? seriesStep(one.tpl) : null, plan = serial ? serial.step : one && !one.series ? template(one.tpl) : null
    if (!plan || plan.kind !== one.kind || (serial || plan).faction !== one.faction || !isWhole(one.id, 1, 1e9) || !regionOf(one.region) || !isWhole(one.stage, 1, one.region === "grauzone" ? 999 : STAGE_MAX) || !isWhole(one.lv, 1, 999) || !isWhole(one.since, 0, 1e6) || !isWhole(one.until, 0, 1e6)) return false
    if (!isWhole(one.n, 1, 99) || !isWhole(one.money, 0, 1e6) || !isWhole(one.now, 0, 99) || ["offen", "laeuft", "fertig"].indexOf(one.state) < 0 || (one.extra && !extraRule(one.extra.id)) || (one.item && !isWhole(one.item.minRar, 0, 5))) return false
    if ((one.kind !== "sammeln" && (one.mats || one.found)) || (one.enemy && !foe(one.enemy))) return false
    if (one.kind === "sammeln") return !!one.mats && Object.keys(one.mats).length > 0 && Object.keys(one.mats).every(id => mat(id) && isWhole(one.mats[id], 1, 999)) && (one.state === "offen" || (!!one.found && Object.keys(one.found).every(id => isWhole(one.found[id], 0, 999))))
    return one.kind !== "jagd" || !!one.series || !!own(PREY, one.enemy)
}
