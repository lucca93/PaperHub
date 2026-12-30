// The expedition from departure to return home: all "tour.*" actions. The math is done in tourkern.mjs, the display in touransicht.mjs (executed here too), the route is built in wegkarte.mjs.
//
// FLOW    phase "weg" → tour.weg → "ort" → tour.wahl, tour.raetsel or tour.kampf → (fight) → "beute" → tour.weiter → "weg" … last location → "ende" → tour.heim
//   tour.start { region, stage, special, mission }   special: id from offerOf · mission: number of a contract or "haupt" · both may be missing
//   tour.weg { to }               column in the next layer
//   tour.wahl { option }          number of the answer from spotView(state).options
//   tour.raetsel { move }         see raetsel.mjs movePuzzle
//   tour.kampf {}                 the fight at the location begins
//   tour.zug { action }           the player character's action, passed on to kampf.act
//   tour.gegner { battle, items } finished step from enemyStep. If it does not match the current fight, it is rejected
//   tour.nehmen { ids } or { alles: true } · tour.zerlegen { id } · tour.liegenlassen { id }
//   tour.weiter {}                after a finished fight, a completed location or the loot
//   tour.mittel { at }            use a belt pouch outside of a fight
//   tour.umkehren {}              anywhere outside of a fight, the loot stays
//   tour.heim {}                  closes the summary
//
// MESSAGES besiegt, kampfende, rast, auftragsort, heimkehr (fields: header of missionen.mjs) · etappe { n, food, text } · ort { place, text } · raetsel { ok, clean, text } · ereignis { id, good, text }
//   notiz { id, text } · gewinn, beute, bauplan (beute.mjs, handwerk.mjs) · zerlegt { n, mats, text } · kauf { money, text } · genommen { ids, text } · liegen { id, text } · mittel { id, text } · gebiet { region, stage, text } · tiefe { n, text } · umgangen { text } · verletzt { text } · plus lieferung (basis.mjs), erfahrung and stufe (held.mjs), all with text
import { chance, clamp, copy, isWhole, pick, plural, quoted as named, roll, seedFrom, thousands } from "./kern.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { DAY_STEPS, REST_COST } from "./balance/basis.mjs"
import { LEGEND } from "./balance/gegenstand.mjs"
import { XP_BOSS, XP_ELITE, XP_PER_FIGHT } from "./balance/held.mjs"
import { CAMP, DEFEAT, EVENT, FIGHT_XP, GOAL_AGAIN, GOAL_XP, HIDEOUT, LOG_LINES, PUZZLE, SEARCH, SNEAK, SPECIAL, STAGE_MAX, START_HP, ZONE_REWARD } from "./balance/tour.mjs"
import { EQUIP, use } from "./data/ausruestung.mjs"
import { weapon } from "./data/waffen.mjs"
import { fallOf, foe } from "./data/gegner.mjs"
import { MISHAPS, PEDLAR_TEXTS, REST_TEXTS, cache, cachesAt, region } from "./data/gebiete.mjs"
import { event } from "./data/ereignisse.mjs"
import {
    AMBUSHED, CACHE_SCENE, CAMP_TEXT, CAUGHT, ELITE_TEXT, FLED, GOAL_DONE, HELD_OUT, HELD_TEXT, HIDEOUTS, HIDEOUT_TEXT, HUNT_TEXT, KIND_SCENE, LURKED, LURK_FAILED, MEETINGS, MISSION_DONE, PUZZLE_END, PUZZLE_SCENE, PUZZLE_TEXT, REGION_SCENE,
    SEARCHED, SNEAKED, STEP_TEXT, WON, WON_BOSS, ZONE_PRIZE
} from "./data/wegtexte.mjs"
import { itemName, rarityOf, wornDown } from "./gegenstand.mjs"
import { difficultyOf, heroStats, hpMaxOf } from "./held.mjs"
import { capacity } from "./inventar.mjs"
import { give, matsText, salvageOf } from "./handwerk.mjs"
import { dailyYield } from "./basis.mjs"
import { quoted, tripMission } from "./missionen.mjs"
import { act, finishBattle, startBattle } from "./kampf.mjs"
import { isClean, makePuzzle, movePuzzle } from "./raetsel.mjs"
import { collect, dropFor } from "./beute.mjs"
import { bossLevelOf, goalText, isZone, makeWay, offerOf, stageName, tripLevel, zoneFacts } from "./wegkarte.mjs"
import {
    alarmFoes, ambushOdds, applyEffect, applyUse, backReason, drawEvent, eventFoes, familyOf, forceOdds, groundOf, groupFor, hasKeys, heal, hurt, isLast, lawsOf, learn, leaveReason, logLine, lootLevel, lurkOdds, makeFight, makeWares, mendWorn, nextOf, nodeOf, openOdds, optionsOf, pay, rationsOf,
    payMoney, payRation, puzzleWish, radiate, refill, rescueOf, searchRisk, sneakOdds, statsFor, stayReason, stepCost, topStage, useNow, costOf, testOdds
} from "./tourkern.mjs"

export { endView, mapView, regionView, spotView, tripView } from "./touransicht.mjs"
export { lootDetail, lootView } from "./beute.mjs"
export { checkTrip, checkWorld } from "./tourpruefung.mjs"

// Initial value of state.world. regions is filled by missionen.mjs (openRegion), flags are flags of all domains, zone is the deepest conquered depth of the Gray area
export const newWorld = () => ({ regions: {}, flags: {}, zone: 0 })

const note = (d, text) => logLine(d, text, LOG_LINES)

// ---- Departure

// A region has a single route per day, and whatever was already taken there today stays gone. Otherwise short trips that cost no day would give endless loot.
// It is recorded on the region: gone = { day, at: ["layer.column"] }. A fight only counts once it is over.
// taken: something has already been taken or answered here, what still comes now is only the consequence of it
const goneOf = (d, id) => { const gone = d.world.regions[id].gone; return gone && gone.day === d.day ? gone.at : [] }
const isSpent = (trip, node) => !!node.bare || !!node.taken || node.done || node === nodeOf(trip) && !!trip.spot && (!trip.spot.fight || !trip.spot.open)
function keepGone(d) {
    const trip = d.trip, at = []
    trip.layers.forEach((row, e) => row.forEach((node, i) => { if (isSpent(trip, node)) at.push(e + "." + i) }))
    if (at.length && !trip.special) d.world.regions[trip.region].gone = { day: d.day, at }
}

function start(d, action) {
    const id = action.region, stage = action.stage === undefined ? 1 : action.stage, area = typeof id === "string" ? region(id) : null, top = area ? topStage(d, id) : 0
    if (!area) return "Dieses Gebiet kennst du nicht."
    const reason = leaveReason(d)
    if (reason) return reason
    if (!top) return "Der Weg nach " + area.name + " ist noch versperrt."
    if (!isWhole(stage, 1, 999) || stage > top) return stageName(id, isWhole(stage, 1, isZone(id) ? 999 : STAGE_MAX) ? stage : 1) + " ist hier noch nicht offen."
    const wanted = action.mission === undefined || action.mission === null ? null : tripMission(d, action.mission), offer = action.special ? offerOf(d) : null
    if (action.mission !== undefined && action.mission !== null) {
        if (!wanted || wanted.region !== id) return "Dieser Auftrag führt nicht hierher."
        if (stage < wanted.stage) return "Dieser Auftrag verlangt " + stageName(id, wanted.stage) + "."
        if (action.special) return "Eine Sonderexpedition lässt keine Zeit für einen Auftrag."
    }
    if (action.special && (!offer || offer.special !== action.special || offer.region !== id || offer.stage !== stage)) return "Dieses Angebot gilt nicht mehr."
    if (offer) d.world.flags.sonder = offer.no
    refill(d, [])
    const lv = tripLevel(d, id, stage), facts = isZone(id) ? zoneFacts(d.seed, stage) : null, boss = facts ? facts.boss : area.boss, seed = seedFrom(d.seed, "weg:" + d.day + ":" + id + (offer ? ":" + offer.special : "")), gone = offer ? [] : goneOf(d, id), own = []
    for (const slot of EQUIP) { const item = d.hero.equip[slot]; if (!item) continue; own.push(item.id); if (item.k === "w") for (const at of Object.keys(item.mods)) if (item.mods[at]) own.push(item.mods[at].id) }
    d.trip = {
        region: id, stage, lv, level: d.hero.level, seed, special: offer ? offer.special : null, mission: wanted, layers: [], at: null, from: null, phase: "weg", spot: null, items: [], goods: { money: 0, mats: {}, ammo: {}, uses: {} }, xp: 0, steps: 0, saved: {}, log: [], outcome: null,
        own, seen: [], fights: 0, calm: 0, alarm: 0, belt: d.hero.belt.map(() => null), opened: "", end: null
    }
    const goldstaub = !!facts && facts.rules.indexOf("goldstaub") >= 0
    d.trip.layers = makeWay({ rng: seed }, { id, lv, special: d.trip.special, boss: wanted || offer ? null : boss, onlyBoss: !!facts && !!boss, mission: wanted, sparse: goldstaub }).map((row, e) => row.map((one, i) => Object.assign(one, { done: false, hold: null }, gone.indexOf(e + "." + i) >= 0 ? { bare: true } : null)))
    note(d, "Tag " + thousands(d.day) + ": Aufbruch nach " + area.name + ", " + stageName(id, stage) + ".")
}

// ---- Locations

const spotOf = (kind, title, scene, text, more) => Object.assign({ kind, title, scene, text, open: true, result: null, loot: null, fight: null, puzzle: null, event: null, cache: null, risk: null, wares: null, tried: [], prize: null, then: null }, more)
const sceneOf = d => REGION_SCENE[d.trip.region]
const result = (text, good, lines, noted) => ({ text, good, lines: lines || [], note: noted || null })

const LAID = {
    kampf(d, node, law, s) {
        const elites = node.kind === "elite" || chance(d, law.elite) ? 1 : 0, enemies = groupFor(d, law, elites), fam = familyOf(enemies), surprised = chance(d, ambushOdds(d, s, law, enemies))
        return spotOf("kampf", node.place, sceneOf(d), (surprised ? AMBUSHED[fam] : pick(d, MEETINGS[fam])) + (elites ? " " + ELITE_TEXT : ""), { fight: makeFight(enemies, { drop: node.kind === "elite" ? "elite" : "kampf", ambush: surprised ? "gegner" : null, locked: surprised }) })
    },
    fund(d, node) {
        const one = pick(d, cachesAt(node.place))
        return spotOf("fund", node.place, CACHE_SCENE[one.id], one.text, { cache: one.id, risk: one.risk })
    },
    versteck: (d, node) => spotOf("versteck", node.place, KIND_SCENE.versteck, pick(d, HIDEOUTS)),
    raetsel(d, node, law, s) {
        const puzzle = makePuzzle(d, puzzleWish(d, s))
        return spotOf("raetsel", node.place, PUZZLE_SCENE[puzzle.kind], pick(d, PUZZLE_TEXT[puzzle.kind]), { puzzle })
    },
    rast: (d, node) => spotOf("rast", node.place, KIND_SCENE.rast, pick(d, REST_TEXTS)),
    haendler: (d, node, law, s) => spotOf("haendler", node.place, KIND_SCENE.haendler, pick(d, PEDLAR_TEXTS), { wares: makeWares(d, s) }),
    ereignis(d, node, law, s) {
        const id = drawEvent(d, s), one = id ? event(id) : null
        if (!one) return LAID.fund(d, node, law)
        d.trip.seen.push(id)
        d.world.flags["ev_" + id] = d.day
        return spotOf("ereignis", one.title, one.scene || sceneOf(d), one.text, { event: id })
    },
    boss(d, node) {
        const area = region(d.trip.region), facts = isZone(d.trip.region) ? zoneFacts(d.seed, d.trip.stage) : null, id = facts ? facts.boss : area.boss
        return spotOf("kampf", node.place, sceneOf(d), area.den[1], { fight: makeFight([{ id, lv: bossLevelOf(d.trip.region, d.trip.stage, d.trip.lv), elite: null }], { drop: "boss", locked: true }) })
    },
    ziel(d, node, law, s) {
        const trip = d.trip, mission = trip.mission && !trip.mission.done ? trip.mission : null
        if (mission) {
            const goal = mission.task === "raetsel" ? missionPuzzle(d, s, mission, node) : mission.task === "fund" || mission.kind === "retten" || !mission.fight ? spotOf("ziel", node.place, mission.scene, mission.text, { prize: "auftrag" }) : null
            if (!mission.fight) return goal
            const enemies = mission.fight.enemies.map(one => ({ id: one.id, lv: clamp(one.lv, 1, LV_MAX), elite: one.elite || null }))
            return spotOf("kampf", node.place, mission.scene, mission.text, { prize: goal ? null : "auftrag", then: goal, fight: makeFight(enemies, { goal: mission.fight.goal && (mission.fight.goal.kind === "halten" || mission.fight.goal.waves) ? mission.fight.goal : null, drop: enemies.some(one => one.elite) ? "elite" : "kampf", locked: true }) })
        }
        const text = goalText(trip.region, node.place) || region(trip.region).goals[0][1]
        if (trip.special !== "jagd") return spotOf("ziel", node.place, sceneOf(d), text)
        const enemies = groupFor(d, law, 1)
        enemies[0].lv = clamp(enemies[0].lv + 1, 1, LV_MAX)
        return spotOf("kampf", node.place, sceneOf(d), HUNT_TEXT, { fight: makeFight(enemies, { drop: "elite", locked: true }), then: spotOf("ziel", node.place, sceneOf(d), text) })
    }
}
function missionPuzzle(d, s, mission, node) {
    const puzzle = makePuzzle(d, puzzleWish(d, s, mission.puzzle))
    return spotOf("raetsel", node.place, mission.scene, mission.text, { puzzle, prize: "auftrag" })
}
function arrive(d, out, law, s) {
    const trip = d.trip, node = nodeOf(trip)
    node.known = true
    if (node.bare) { node.done = true; out.push({ kind: "ort", place: node.place, text: node.place + ": Hier warst du heute schon." }); return }
    trip.phase = "ort"
    if (node.hold) { trip.spot = Object.assign(node.hold, { text: HELD_TEXT }); node.hold = null } else trip.spot = LAID[node.kind === "elite" ? "kampf" : node.kind](d, node, law, s)
    out.push({ kind: "ort", place: node.place, text: trip.spot.title + "." })
}

// ---- A leg

function walk(d, action, out) {
    const trip = d.trip
    if (trip.phase !== "weg") return "Hier ist noch etwas offen."
    const s = statsFor(d), law = lawsOf(d), hero = d.hero
    if (s.burden === "zuviel") return capacity(d).note
    if (nextOf(d, s).indexOf(action.to) < 0) return "Dorthin führt von hier kein Weg."
    const cost = stepCost(d, law), saved = s.rules.genuegsam && chance(d, s.rules.genuegsam.chance), food = Math.max(0, cost.food - (saved ? 1 : 0)), paid = Math.min(food, cost.have), lines = []
    trip.from = trip.at
    trip.at = [trip.at ? trip.at[0] + 1 : 0, action.to]
    trip.steps++
    payRation(d, paid)
    lines.push(paid ? "−" + plural(paid, "Eintopfdose", "Eintopfdosen") : saved && !food ? "Du kommst ohne Eintopf aus" : "Kein Eintopf")
    if (food > paid) lines.push(STEP_TEXT.hungry, "−" + thousands(hurt(d, (food - paid) * cost.hungry / Math.max(1, cost.missing), s.hpMax)) + " Lebenspunkte")
    if (law.hp) lines.push("−" + thousands(hurt(d, law.hp, s.hpMax)) + " Lebenspunkte")
    if (law.rad) { const n = radiate(d, law.rad, s); if (n) lines.push("+" + String(n).replace(".", ",") + " Strahlung") }
    if (law.wear) { for (const slot of EQUIP) if (hero.equip[slot]) hero.equip[slot].dur = wornDown(hero.equip[slot], law.wear, s.all); lines.push("Deine Ausrüstung nutzt sich ab") }
    if (law.mine) { if (chance(d, law.mine.chance)) lines.push(STEP_TEXT.mine, "−" + thousands(hurt(d, law.mine.hp, s.hpMax)) + " Lebenspunkte"); else if (chance(d, 30)) lines.push(STEP_TEXT.dodged) }
    if (s.fx.indexOf("wanderer") >= 0) { const n = heal(d, LEGEND.wanderer.hp, false, s); if (n) lines.push("Wandersegen: +" + thousands(n) + " Lebenspunkte") }
    const text = lines.map(one => /[.»]$/.test(one) ? one : one + ".").join(" ")
    out.push({ kind: "etappe", n: trip.steps, food: paid, text })
    arrive(d, out, law, s)
    note(d, (trip.spot ? trip.spot.title : nodeOf(trip).place) + ". " + text)
}

// ---- Moving on and arriving

function leave(d, out) {
    const trip = d.trip, spot = trip.spot
    refill(d, trip.belt)
    if (spot && spot.then) { nodeOf(trip).taken = true; trip.spot = spot.then; trip.phase = "ort"; return }
    nodeOf(trip).done = true
    trip.spot = null
    if (isLast(trip)) finish(d, "sieg", out)
    else trip.phase = "weg"
}
// Show loot as soon as there is some, otherwise it stays with the result
function toLoot(d, title, text, loot) {
    d.trip.spot.loot = Object.assign({ title, text }, loot)
    d.trip.spot.open = false
    d.trip.phase = "beute"
}
const missionDone = (d, out) => { const mission = d.trip.mission; mission.done = true; note(d, "Auftrag am Ort erledigt: " + quoted(mission.title) + "."); out.push({ kind: "auftragsort", mission: mission.id, text: quoted(mission.title) + ": Am Ort ist alles getan." }) }
// The loot at the last location. Special expeditions guarantee something
function goalLoot(d, out) {
    const trip = d.trip, law = lawsOf(d), wish = { spot: "ziel", region: trip.region, lv: lootLevel(d, law), stage: trip.stage, boost: law.luck, more: law.money }
    if (trip.special === "sturm") wish.min = SPECIAL.sturm.minRar
    if (trip.special === "konvoi") Object.assign(wish, { min: SPECIAL.konvoi.minRar, kinds: ["w"], packs: SPECIAL.konvoi.ammo, ammo: 100 })
    if (trip.special === "signal") Object.assign(wish, { min: SPECIAL.signal.minQ - 1, kinds: ["m"], plan: 60 })
    if (trip.special === "jagd") wish.min = SPECIAL.jagd.minRar
    const loot = dropFor(d, wish)
    if (isZone(trip.region) && chance(d, ZONE_REWARD.splitter)) loot.mats.echosplitter = (loot.mats.echosplitter || 0) + 1
    learn(d, XP_PER_FIGHT(trip.lv) * GOAL_XP, out)
    collect(d, loot, out)
    return loot
}
// Two loots into one, title and text stay
function pour(loot, more) {
    loot.items = loot.items.concat(more.items)
    loot.money += more.money
    for (const part of ["mats", "ammo", "uses"]) for (const id of Object.keys(more[part])) give(loot[part], id, more[part][id])
    loot.plan = loot.plan || more.plan
    loot.note = loot.note || more.note
}
function takeGoal(d, out, id) {
    const spot = d.trip.spot, mission = spot.prize === "auftrag" ? d.trip.mission : null
    if (mission) missionDone(d, out)
    const loot = goalLoot(d, out), act = rescueOf(d, id), more = act ? applyEffect(d, act.fx, out, true, lawsOf(d)) : null, text = act ? act.done + (more.lines.length ? " " + more.lines.join(", ") + "." : "") : mission ? MISSION_DONE[mission.task] : GOAL_DONE
    if (more) pour(loot, more.loot)
    toLoot(d, spot.title, text + (loot.mats.echosplitter ? " " + ZONE_PRIZE : ""), loot)
}

// ---- Answers

function runEvent(d, spot, id, out, s) {
    const at = Number(id.slice(7)), one = event(spot.event).options[at], odds = one.test ? testOdds(d, s, one.test) : null
    pay(d, costOf(d, s, one.cost))
    const good = !odds || chance(d, odds.chance), done = applyEffect(d, good ? one.good : one.bad, out, good, lawsOf(d))
    learn(d, XP_PER_FIGHT(d.trip.lv) * EVENT.done, out)
    out.push({ kind: "ereignis", id: spot.event, good, text: done.text })
    note(d, spot.title + ": " + one.text + ".")
    spot.result = result(done.text, good, done.lines, done.note)
    spot.fight = done.fight
    if (done.fight) { nodeOf(d.trip).taken = true; for (const item of done.loot.items) d.trip.items.push(item); return }
    spot.open = false
    if (done.loot.items.length) spot.loot = Object.assign({ title: spot.title, text: done.text }, done.loot)
}
// Only items need the "Loot" page, everything else is already in the result
function camp(d, spot, id, out, s) {
    const law = lawsOf(d), lines = []
    if (id === "kochen") payRation(d, CAMP.cook.food)
    if (id === "schlafen" || id === "kochen") { const n = heal(d, (id === "kochen" ? CAMP.cook.heal : CAMP.sleep) * law.rest, false, s); lines.push("+" + thousands(n) + " Lebenspunkte") }
    if (id === "schlafen") { const n = radiate(d, CAMP.rad, s); if (n) lines.push("−" + String(Math.abs(n)).replace(".", ",") + " Strahlung") }
    if (id === "flicken") lines.push(plural(mendWorn(d, CAMP.mend), "Stück", "Stücke") + " geflickt")
    if (id === "umsehen") { for (const row of d.trip.layers) for (const node of row) node.known = true; d.trip.calm += CAMP.look; lines.push("Der ganze Weg liegt offen", "Beim nächsten Kampf fehlt ein Gegner") }
    spot.result = result(CAMP_TEXT[id], true, lines)
    spot.open = false
    out.push({ kind: "rast", text: "Gerastet: " + lines.join(", ") + "." })
}
function searchCache(d, spot, id, out, s) {
    const law = lawsOf(d), deep = id === "gruendlich", how = deep ? SEARCH.deep : SEARCH.quick, trove = cache(spot.cache), bad = deep && chance(d, searchRisk(d, law)), lines = []
    const loot = dropFor(d, { spot: "fund", region: d.trip.region, lv: lootLevel(d, law), stage: d.trip.stage, items: how.items, money: how.money, mats: how.mats, lean: trove.kinds, boost: law.luck, more: law.money })
    let text = pick(d, SEARCHED[deep ? "deep" : "quick"])
    if (bad) {
        text = MISHAPS[trove.risk] + " " + SEARCHED.bad
        if (trove.risk === "strahl") lines.push("+" + String(radiate(d, SEARCH.strahl, s)).replace(".", ",") + " Strahlung")
        else if (trove.risk !== "laerm") lines.push("−" + thousands(hurt(d, SEARCH[trove.risk], s.hpMax)) + " Lebenspunkte")
    }
    collect(d, loot, out)
    if (lines.length) out.push({ kind: "verletzt", text: lines.join(", ") + "." })
    toLoot(d, spot.title, text + (lines.length ? " " + lines.join(", ") + "." : ""), loot)
    if (bad && trove.risk === "laerm") spot.then = spotOf("kampf", spot.title, sceneOf(d), MISHAPS.laerm, { fight: makeFight(eventFoes(d, law, { n: 2 }), { ambush: "gegner", locked: true }) })
}
function openHideout(d, spot, id, out, s) {
    spot.tried.push(id)
    if (hasKeys(s) || chance(d, openOdds(d, id).chance)) {
        const law = lawsOf(d), loot = dropFor(d, { spot: "versteck", region: d.trip.region, lv: lootLevel(d, law), stage: d.trip.stage, boost: law.luck, more: law.money })
        collect(d, loot, out)
        toLoot(d, spot.title, HIDEOUT_TEXT[id].good, loot)
        return
    }
    const lines = id === "st" ? ["−" + thousands(hurt(d, HIDEOUT.hurt, s.hpMax)) + " Lebenspunkte"] : []
    spot.result = result(HIDEOUT_TEXT[id].bad, false, lines)
    spot.open = spot.tried.length < 2
}
function puzzleLoot(d, spot, text, out) {
    if (spot.prize === "auftrag") { takeGoal(d, out); return }
    const law = lawsOf(d), loot = dropFor(d, { spot: "raetsel", region: d.trip.region, lv: lootLevel(d, law), stage: d.trip.stage, boost: law.luck, more: law.money })
    collect(d, loot, out)
    toLoot(d, spot.title, text, loot)
}
function puzzleLost(d, spot, text, lines, out) {
    const law = lawsOf(d)
    if (spot.prize === "auftrag") {
        lines.push("−" + thousands(hurt(d, GOAL_AGAIN)) + " Lebenspunkte")
        spot.puzzle = makePuzzle(d, puzzleWish(d, statsFor(d), spot.puzzle.kind))
        spot.result = result(PUZZLE_END.again, false, lines)
        return
    }
    spot.result = result(text, false, lines)
    if (law.alarm) { spot.result.text += " " + PUZZLE_END.alarm; spot.fight = makeFight(alarmFoes(d, law), { locked: true }) } else spot.open = false
    out.push({ kind: "raetsel", ok: false, clean: false, text: "Das Schloss bleibt zu." })
}
function forceLock(d, spot, out, s) {
    if (chance(d, forceOdds(d).chance)) { puzzleLoot(d, spot, PUZZLE_END.force, out); return }
    puzzleLost(d, spot, PUZZLE_END.forceBad, ["−" + thousands(hurt(d, PUZZLE.force.hurt, s.hpMax)) + " Lebenspunkte"], out)
}
function buy(d, spot, id, out) {
    const ware = spot.wares[Number(id.slice(4))], name = ware.item ? itemName(ware.item) : ware.n + " × " + use(ware.use).name
    payMoney(d, ware.price)
    ware.sold = true
    if (ware.item) d.trip.items.push(copy(ware.item)); else { give(d.trip.goods.uses, ware.use, ware.n); refill(d, d.trip.belt) }
    out.push({ kind: "kauf", money: ware.price, text: name + " gekauft: −" + plural(ware.price, "Marke", "Marken") + "." })
}
function sneakOrLurk(d, spot, id, out, s) {
    const fight = spot.fight, lurk = id === "lauern", odds = lurk ? lurkOdds(d) : sneakOdds(d, s, fight.enemies.length)
    fight.locked = true
    if (!chance(d, odds.chance)) { fight.ambush = "gegner"; spot.result = result(pick(d, lurk ? LURK_FAILED : CAUGHT), false); return }
    if (lurk) {
        if (fight.enemies.length > 1) fight.enemies.splice(fight.enemies.length - 1, 1)
        fight.ambush = "held"
        spot.result = result(pick(d, LURKED), true)
        return
    }
    spot.fight = null
    spot.open = false
    spot.result = result(pick(d, SNEAKED), true, ["+" + thousands(learn(d, XP_PER_FIGHT(d.trip.lv) * SNEAK.xp, out)) + " Erfahrung"])
    out.push({ kind: "umgangen", text: "Du bist ohne Kampf vorbeigekommen." })
}
const ANSWERS = {
    kampf: sneakOrLurk, ereignis: runEvent, rast: camp, fund: searchCache, versteck: openHideout, haendler: buy,
    raetsel: (d, spot, id, out, s) => forceLock(d, spot, out, s), ziel: (d, spot, id, out) => takeGoal(d, out, id)
}
function choose(d, action, out) {
    const trip = d.trip, s = statsFor(d), list = optionsOf(d, s), one = isWhole(action.option, 0, 99) ? list[action.option] : null
    if (trip.phase !== "ort" || !list.length) return "Hier gibt es nichts zu entscheiden."
    if (!one) return "Diese Möglichkeit gibt es hier nicht."
    if (one.reason) return one.reason
    if (one.id === "kampf") return fightNow(d, out)
    ANSWERS[trip.spot.fight ? "kampf" : trip.spot.kind](d, trip.spot, one.id, out, s)
}

// ---- Combat

function fightNow(d, out) {
    const trip = d.trip, fight = trip && trip.phase === "ort" && trip.spot.open ? trip.spot.fight : null
    if (!fight) return "Hier ist niemand, gegen den du kämpfen könntest."
    const refused = startBattle(d, { enemies: fight.enemies, region: trip.region, ground: groundOf(d), goal: fight.goal, ambush: fight.ambush, rules: { sight: lawsOf(d).field } }, out)
    if (refused) return refused
    trip.phase = "kampf"
    trip.fights++
}
// Weapon class of the last hit per fallen enemy, for contracts and achievements
function markKills(fight, before, after) {
    const w = after.kit.weapons[before.kit.active], cls = w ? weapon(w.base).cls : "nah"
    for (let i = before.fallen.length; i < after.fallen.length; i++) if (after.fallen[i].by === "held") fight.cls[i] = cls
}
function play(d, action, out) {
    if (!d.battle || !d.trip || d.trip.phase !== "kampf") return "Gerade kämpfst du nicht."
    const before = d.battle, done = act(before, action.action)
    if (!done.ok) return done.error
    markKills(d.trip.spot.fight, before, done.battle)
    d.battle = done.battle
    for (const one of done.items) out.push(one)
}
// A step from the worker belongs to the current fight if its randomness is a few rolls further and its order continues the present one.
// Recomputing would mean computing the whole turn once more in the interface, and exactly that is what the worker is meant to avoid.
const STEP = 0x6D2B79F5
function inverse(n) { let x = n; for (let i = 0; i < 5; i++) x = Math.imul(x, 2 - Math.imul(n, x)); return x }
const BACK = inverse(STEP), MOST_ROLLS = 100000
const rollsBetween = (a, b) => Math.imul((b - a) | 0, BACK) >>> 0
export function fitsBattle(now, next) {
    if (!now || now.result || now.turn !== "gegner" || !next || typeof next !== "object" || !Array.isArray(next.units) || !Array.isArray(next.queue) || !Array.isArray(next.fallen) || !next.kit) return false
    for (const key of ["region", "ground", "plan", "lv", "sight"]) if (now[key] !== next[key]) return false
    if (!isWhole(next.rng, 0, 4294967295) || rollsBetween(now.rng, next.rng) > MOST_ROLLS || next.next < now.next || next.fallen.length < now.fallen.length) return false
    if (now.fallen.some((one, i) => next.fallen[i].id !== one.id || next.fallen[i].how !== one.how) || next.units[0].uid !== 1 || next.kit.hits < now.kit.hits) return false
    // Whoever is still standing was already there or has just joined
    if (next.units.some(one => one.uid < now.next && !now.units.some(old => old.uid === one.uid && old.kind === one.kind))) return false
    if (next.result) return next.round === now.round || next.round === now.round + 1
    // It was the turn of the first one still alive. After that it continues with the rest, or the round is over because none of them is still standing
    const rest = now.queue.slice(now.queue.findIndex(uid => now.units.some(one => one.uid === uid)) + 1)
    if (next.turn === "gegner") return next.round === now.round && next.queue.length === rest.length && rest.every((uid, i) => next.queue[i] === uid)
    return next.turn === "held" && next.round === now.round + 1 && !rest.some(uid => next.units.some(one => one.uid === uid))
}
function foeStep(d, action, out) {
    if (!d.battle || !d.trip || d.trip.phase !== "kampf") return "Gerade kämpfst du nicht."
    if (!fitsBattle(d.battle, action.battle)) return "Dieser Zug gehört zu einem anderen Augenblick."
    markKills(d.trip.spot.fight, d.battle, action.battle)
    d.battle = action.battle
    if (Array.isArray(action.items)) for (const one of action.items) out.push(one)
}

function bossDown(d, out) {
    const trip = d.trip, area = region(trip.region), known = d.world.regions[trip.region]
    if (isZone(trip.region)) { known.boss = Math.max(known.boss || 0, trip.stage); return }
    known.boss = Math.max(known.boss || 0, trip.stage)
    if (trip.stage < STAGE_MAX && (known.stage || 1) <= trip.stage) {
        known.stage = trip.stage + 1
        const text = area.name + ": " + stageName(trip.region, known.stage) + " ist jetzt offen."
        trip.opened = text
        note(d, text)
        out.push({ kind: "gebiet", region: trip.region, stage: known.stage, text })
    }
}
function victory(d, done, spot, out) {
    const trip = d.trip, fight = spot.fight, law = lawsOf(d), down = done.kills.filter(one => one.how === "besiegt" && !one.extra), hero = down.filter(one => one.boss)[0], last = hero || down[down.length - 1], lines = []
    const loot = dropFor(d, { spot: hero ? "boss" : fight.drop === "boss" ? "elite" : fight.drop, enemies: down.map(one => ({ id: one.id, elite: one.elite.length > 0 })), region: trip.region, lv: hero ? hero.lv : lootLevel(d, law), stage: trip.stage, boost: law.luck, more: law.money, packs: trip.special === "konvoi" ? SPECIAL.konvoi.ammo : 1 })
    if (hero) bossDown(d, out)
    collect(d, loot, out)
    let text = last ? fallOf(last.id, last.uid || 0) + " " + (hero ? WON_BOSS : pick(d, WON)) : HELD_OUT
    if (fight.win) {
        const more = applyEffect(d, fight.win, out, true, law)
        text = more.text
        for (const one of more.lines) lines.push(one)
        pour(loot, more.loot)
    }
    if (spot.prize === "auftrag") {
        missionDone(d, out)
        const more = goalLoot(d, out)
        text = MISSION_DONE.kampf
        pour(loot, more)
    }
    fight.enemies = []
    spot.fight = null
    toLoot(d, hero ? foe(hero.id).name + " besiegt" : "Gewonnen", text + (lines.length ? " " + lines.join(", ") + "." : ""), loot)
}
function fled(d, waiting, done, spot) {
    const trip = d.trip, left = done.kills.filter(one => one.how === "entkommen" && !one.extra).map(one => ({ id: one.id, lv: one.lv, elite: one.elite.length ? one.elite : null })).concat(waiting), node = nodeOf(trip)
    if (left.length) node.hold = Object.assign({}, spot, { result: null, fight: Object.assign({}, spot.fight, { enemies: left, ambush: null, locked: true, cls: {} }) })
    // Back to the previous location: legs count how far you have come. Otherwise fleeing three times at the gate would be a whole day
    trip.at = trip.from
    trip.steps = trip.at ? trip.at[0] + 1 : 0
    trip.spot = null
    trip.phase = "weg"
    note(d, FLED)
}
function endFight(d, out) {
    const trip = d.trip, spot = trip.spot, fight = spot.fight, waiting = d.battle.wait.filter(one => !one.extra).map(one => ({ id: one.id, lv: one.lv, elite: one.elite || null })), belt = d.hero.belt.map(one => one ? one.id : null)
    const done = finishBattle(d, out), kills = done.kills, down = kills.filter(one => one.how === "besiegt"), counted = kills.filter(one => !one.extra)
    for (let i = 0; i < belt.length; i++) if (belt[i] && !d.hero.belt[i]) trip.belt[i] = belt[i]
    let used = 0, threat = 0
    for (const id of Object.keys(done.uses)) used += done.uses[id]
    for (let i = 0; i < kills.length; i++) if (kills[i].how === "besiegt") out.push({ kind: "besiegt", enemy: kills[i].id, elite: kills[i].elite.length > 0, cls: fight.cls[i] || null, region: trip.region, stage: trip.stage, text: kills[i].name + " besiegt." })
    out.push({ kind: "kampfende", result: done.result, rounds: done.rounds, used, boss: done.boss, hits: done.hits, foes: down.length, hp: clamp(d.hero.hp / hpMaxOf(d), 0, 1), text: done.result === "sieg" ? "Gewonnen in " + plural(done.rounds, "Runde", "Runden") + "." : done.result === "flucht" ? "Entkommen." : "Du gehst zu Boden." })
    for (const one of counted) threat += one.how === "besiegt" ? one.threat : one.how === "geflohen" && done.result === "sieg" ? one.threat * FIGHT_XP.fled : 0
    if (threat > 0 && done.result !== "niederlage") learn(d, XP_PER_FIGHT(done.lv) * (done.boss ? XP_BOSS : clamp(threat / FIGHT_XP.group, done.result === "sieg" ? FIGHT_XP.lo : 0, FIGHT_XP.hi) * (counted.some(one => one.how === "besiegt" && one.elite.length) ? XP_ELITE : 1)), out)
    refill(d, trip.belt)
    if (done.result === "sieg") { note(d, "Kampf gewonnen: " + spot.title + "."); victory(d, done, spot, out); return }
    if (done.result === "flucht") { fled(d, waiting, done, spot); return }
    note(d, "Niederlage: " + spot.title + ".")
    finish(d, "niederlage", out)
}

// ---- Return home. Everything happens here, tour.heim afterwards only removes the summary. The storage may grow beyond its limit in the process so that nothing is lost.

const keepShare = (table, part) => { const lost = {}; for (const id of Object.keys(table)) { const n = Math.ceil(table[id] * part); if (n > 0) { lost[id] = n; table[id] -= n; if (!table[id]) delete table[id] } } return lost }
function finish(d, outcome, out) {
    const trip = d.trip, hero = d.hero, hard = difficultyOf(d), lost = outcome === "niederlage", dead = lost && hard.last, known = d.world.regions[trip.region], bag = trip.goods, steps = trip.steps, max = hpMaxOf(d), hp = clamp(hero.hp / max, 0, 1), gone = { items: [], money: 0 }
    let items = trip.items
    if (lost) {
        items = trip.items.filter(one => trip.own.indexOf(one.id) >= 0 || !chance(d, hard.lose * 100))
        gone.items = trip.items.filter(one => items.indexOf(one) < 0).map(itemName)
        gone.money = Math.ceil(bag.money * hard.lose)
        bag.money -= gone.money
        for (const part of ["mats", "ammo", "uses"]) keepShare(bag[part], hard.lose)
        if (DEFEAT.wearFrom.indexOf(d.difficulty) >= 0) { const all = heroStats(d, { weapons: false }).all; for (const slot of EQUIP) if (hero.equip[slot]) hero.equip[slot].dur = wornDown(hero.equip[slot], DEFEAT.wear, all) }
    }
    const mats = copy(bag.mats), end = {
        outcome, dead, money: bag.money, mats, ammo: copy(bag.ammo), uses: copy(bag.uses), xp: trip.xp, steps, days: steps >= DAY_STEPS ? 1 : 0, items: items.map(one => ({ id: one.id, k: one.k, base: one.base, title: itemName(one), rarity: rarityOf(one).id, lv: one.lv || 0, uq: one.uq || null })),
        lost: gone, mission: trip.mission ? { title: trip.mission.title, done: trip.mission.done } : null, opened: trip.opened, weak: false, text: Math.floor(roll(d) * 1000), yield: null
    }
    d.goods.money += bag.money
    for (const part of ["mats", "ammo", "uses"]) for (const id of Object.keys(bag[part])) give(d.goods[part], id, bag[part][id])
    if (items.length) d.stash = Object.assign({}, d.stash, { items: d.stash.items.concat(items) })
    trip.items = []
    trip.goods = { money: 0, mats: {}, ammo: {}, uses: {} }
    known.runs = (known.runs || 0) + 1
    if (outcome === "sieg") {
        known.wins = (known.wins || 0) + 1
        known.best = Math.max(known.best || 0, trip.stage)
        if (isZone(trip.region) && trip.stage > (d.world.zone || 0)) {
            d.world.zone = trip.stage
            end.opened = "Tiefe " + (trip.stage + 1) + " der Grauzone liegt offen."
            out.push({ kind: "tiefe", n: trip.stage, text: "Tiefe " + trip.stage + " der Grauzone bezwungen." })
        }
    }
    if (lost) hero.hp = Math.max(1, Math.round(max * DEFEAT.hp))
    dailyYield(d, out)
    end.yield = copy(d.base.yield)
    if (steps >= DAY_STEPS) d.day++
    else keepGone(d)
    // Whoever still has stew for one rest does not already get this for one step outside the door
    if (!lost && hero.hp < Math.ceil(max * START_HP) && (steps >= DAY_STEPS || rationsOf(d) < REST_COST)) { hero.hp = Math.ceil(max * START_HP); end.weak = true }
    if (dead) hero.hp = 0
    end.hp = hero.hp
    trip.outcome = outcome
    trip.phase = "ende"
    trip.spot = null
    trip.end = end
    out.push({ kind: "heimkehr", region: trip.region, stage: trip.stage, outcome, steps, hp, mats: copy(mats), text: dead ? "Du kommst nicht zurück." : lost ? "Du erwachst in Posten 9." : "Zurück in Posten 9." })
}
function goHome(d) {
    const marks = d.trip.belt
    d.trip = null
    refill(d, marks)
}

// ---- Loot and backpack

const calm = d => !d.trip ? "Du bist nicht unterwegs." : d.battle ? "Mitten im Kampf ist dafür keine Zeit." : d.trip.phase === "ende" ? "Die Expedition ist vorbei." : ""
const groundItems = d => d.trip.phase === "beute" && d.trip.spot.loot ? d.trip.spot.loot.items : []
const without = (list, id) => { for (let i = 0; i < list.length; i++) if (list[i].id === id) return list.splice(i, 1)[0]; return null }
function take(d, action, out) {
    const reason = calm(d), ground = d.trip ? groundItems(d) : []
    if (reason) return reason
    const ids = action.alles ? ground.map(one => one.id) : Array.isArray(action.ids) ? action.ids : []
    if (!ids.length || !ids.every((id, i) => ids.indexOf(id) === i && ground.some(one => one.id === id))) return "Das liegt hier nicht."
    const names = []
    for (const id of ids) { const item = without(ground, id); names.push(itemName(item)); d.trip.items.push(item) }
    out.push({ kind: "genommen", ids: ids.slice(), text: (names.length > 2 ? plural(names.length, "Stück", "Stücke") : names.join(" und ")) + " eingesteckt." })
}
const findHere = (d, id) => { for (const list of [groundItems(d), d.trip.items]) for (const one of list) if (one.id === id) return { item: one, list }; return null }
function scrap(d, action, out) {
    const reason = calm(d), at = reason ? null : findHere(d, action.id)
    if (reason) return reason
    if (!at) return "Das hast du nicht bei dir."
    if (at.item.fav) return "Das Stück ist als Liebling geschützt."
    const got = salvageOf(d, at.item), name = itemName(at.item)
    without(at.list, action.id)
    for (const id of Object.keys(got.mats)) give(d.trip.goods.mats, id, got.mats[id])
    if (got.ammo && got.rounds) give(d.trip.goods.ammo, got.ammo, got.rounds)
    for (const one of got.mods) at.list.push(one)
    out.push({ kind: "zerlegt", n: 1, mats: got.mats, text: named(name) + " zerlegt: " + matsText(got.mats) + (got.mods.length ? ", dazu " + plural(got.mods.length, "Modul", "Module") : "") + "." })
}
function drop(d, action, out) {
    const reason = calm(d), at = reason ? null : findHere(d, action.id)
    if (reason) return reason
    if (!at) return "Das hast du nicht bei dir."
    if (at.item.fav) return "Das Stück ist als Liebling geschützt."
    const item = without(at.list, action.id), ground = groundItems(d)
    if (d.trip.phase === "beute" && at.list !== ground) { ground.push(item); out.push({ kind: "liegen", id: item.id, text: named(itemName(item)) + " abgelegt." }); return }
    out.push({ kind: "liegen", id: item.id, text: named(itemName(item)) + " bleibt hier." })
}
function useBelt(d, action, out) {
    const reason = calm(d), one = reason || !isWhole(action.at, 0, d.hero.belt.length - 1) ? null : d.hero.belt[action.at]
    if (reason) return reason
    if (!one || one.n < 1) return "Dieses Fach ist leer."
    const s = statsFor(d), now = useNow(d, s, one.id)
    if (now.reason) return now.reason
    const id = one.id, text = applyUse(d, id, s)
    if (one.n > 1) one.n--; else { d.hero.belt[action.at] = null; d.trip.belt[action.at] = id }
    refill(d, d.trip.belt)
    out.push({ kind: "mittel", id, text })
}

// ---- Puzzles

function puzzleMove(d, action, out) {
    const trip = d.trip, spot = trip && trip.phase === "ort" ? trip.spot : null
    if (!spot || !spot.puzzle || !spot.open || spot.fight) return "Hier gibt es nichts zu knobeln."
    const done = movePuzzle(spot.puzzle, action.move)
    if (!done.ok) return done.error
    spot.puzzle = done.puzzle
    spot.result = null
    if (done.puzzle.done === "geloest") {
        const clean = isClean(done.puzzle)
        learn(d, XP_PER_FIGHT(trip.lv) * PUZZLE.xp * (clean ? 1 + PUZZLE.clean : 1), out)
        out.push({ kind: "raetsel", ok: true, clean, text: clean ? "Sauber gelöst." : "Gelöst." })
        note(d, spot.title + ": Rätsel gelöst.")
        puzzleLoot(d, spot, clean ? PUZZLE_END.clean : PUZZLE_END.good, out)
    } else if (done.puzzle.done) puzzleLost(d, spot, PUZZLE_END.bad, [], out)
}

// ---- Moving on and turning back

function onward(d, action, out) {
    const trip = d.trip, spot = trip ? trip.spot : null
    if (!trip) return "Du bist nicht unterwegs."
    if (trip.phase === "kampf") { if (!d.battle.result) return "Der Kampf ist noch nicht vorbei."; endFight(d, out); return }
    if (trip.phase === "ende") return "Die Expedition ist vorbei."
    if (trip.phase === "weg") return "Wähle zuerst den nächsten Ort."
    if (trip.phase === "beute") {
        const now = capacity(d)
        if (now.over) return now.note
        const left = spot.loot.items.length
        spot.loot = null
        if (left) note(d, plural(left, "Stück", "Stücke") + " liegen gelassen.")
        leave(d, out)
        return
    }
    const reason = stayReason(d)
    if (reason) return reason
    if (!spot.open && spot.loot) { trip.phase = "beute"; return }
    leave(d, out)
}
// Whoever has done everything at the last location does not turn back but is finished
function turnBack(d, action, out) {
    const reason = backReason(d), trip = d.trip
    if (reason) return reason
    const last = isLast(trip) && trip.phase !== "weg" && !trip.spot.open && !trip.spot.then
    note(d, last ? "Heimweg." : "Umgekehrt nach " + plural(trip.steps, "Etappe", "Etappen") + ".")
    finish(d, last ? "sieg" : "zurueck", out)
}

// ---- Actions. battle and stash are replaced instead of modified and are therefore not listed under parts: that saves the copy on the device, and unchanged storage stays cheap to save.

const AWAY = ["hero", "goods", "base", "world", "quests", "trip"]
const onTrip = run => (d, action, out) => d.trip ? run(d, action, out) : "Du bist nicht unterwegs."
export const ACTIONS = {
    "tour.start": { parts: ["hero", "goods", "world"], run: start },
    "tour.weg": { parts: ["hero", "goods", "world", "trip"], run: onTrip(walk) },
    "tour.wahl": { parts: AWAY, run: onTrip(choose) },
    "tour.raetsel": { parts: AWAY, run: onTrip(puzzleMove) },
    "tour.kampf": { parts: ["trip"], run: onTrip((d, action, out) => fightNow(d, out)) },
    "tour.zug": { parts: ["trip"], run: play },
    "tour.gegner": { parts: ["trip"], run: foeStep },
    "tour.nehmen": { parts: ["trip"], run: take },
    "tour.zerlegen": { parts: ["trip"], run: scrap },
    "tour.liegenlassen": { parts: ["trip"], run: drop },
    "tour.weiter": { parts: AWAY, run: onTrip(onward) },
    "tour.mittel": { parts: ["hero", "trip"], run: useBelt },
    "tour.umkehren": { parts: AWAY, run: onTrip(turnBack) },
    "tour.heim": { parts: ["hero", "goods", "trip"], run: onTrip((d, action, out) => { if (d.trip.phase !== "ende") return "Du bist noch unterwegs."; goHome(d) }) }
}
