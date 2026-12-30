// Test player for whole expeditions. It only reads the views and returns their actions unchanged, exactly like the UI.
//   makeLife(seed, wish)     complete game state with a matching character     wish: { level, style, difficulty, origin, open: [regions], stage }
//   offered(state)           all actions that the view currently offers: [{ can, action, from }]
//   decide(state, r, how)    next action     r: { rng } own randomness · how: { bold: looks for fights, flee: percent flight per round, wild: nonsense too in fights, short: end fights at once, value = percent wins, otherwise flight }
//   endBattle(state, result)  ends the running fight at once, for everything that does not test the fight itself     result: "sieg" | "flucht" | "niederlage"
//   travel(state, r, how, watch)   plays up to the tally. watch(state, action, result) sees every step. → { state, steps, items: all messages }
import { apply, newGame } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { chance, pick } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { LEVEL_CAP } from "../../modules/ch.paperhub.oedland/rules/balance/grund.mjs"
import { REGIONS } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { enemyStep, fleeView } from "../../modules/ch.paperhub.oedland/rules/kampf.mjs"
import { solvePuzzle } from "../../modules/ch.paperhub.oedland/rules/raetsel.mjs"
import { tripView } from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { choose, makeFighter } from "./spieler.mjs"

export function makeLife(seed, wish) {
    const how = Object.assign({ level: 1, style: "gewehr", difficulty: "normal", open: null, stage: 1 }, wish), level = Math.min(LEVEL_CAP, how.level), state = JSON.parse(JSON.stringify(newGame({ name: "Probe", origin: how.origin || "kaserne", difficulty: how.difficulty }, seed)))
    if (level > 1) {
        const d = makeFighter({ rng: state.rng, nextId: state.nextId, seed: state.seed }, how.style, level, { difficulty: how.difficulty })
        state.hero = d.hero
        state.nextId = d.nextId
        state.rng = d.rng
        state.goods.ammo = { kurz: 300, lang: 300, schrot: 300, zelle: 300, bolzen: 300 }
        state.goods.money = 60 * level
        Object.assign(state.goods.uses, { ration: 30, binde: 8, tasche: 2, jod: 3 })
    }
    for (const one of REGIONS) if (!how.open || how.open.indexOf(one.id) >= 0) state.world.regions[one.id] = { open: true, runs: 0, wins: 0, boss: 0, stage: how.stage, best: 0 }
    if (how.stage > 1) state.world.zone = how.stage - 1
    return JSON.parse(JSON.stringify(state))
}

export function offered(state) {
    const v = tripView(state), out = [], add = (from, one) => { if (one && one.action) out.push({ from, can: one.can, reason: one.reason, action: one.action }) }
    if (!v) return out
    for (const one of v.next || []) add("weg", one)
    for (const one of v.belt || []) add("mittel", one)
    if (v.spot) { for (const one of v.spot.options) add("antwort", one); add("weiter", v.spot.leave) }
    if (v.phase !== "ort") add("weiter", v.go)
    add("umkehren", v.back)
    if (v.loot) {
        for (const item of v.loot.items) for (const type of ["tour.zerlegen", "tour.liegenlassen"]) out.push({ from: "beute", can: true, reason: "", action: { type, id: item.id } })
        for (const item of v.loot.items) out.push({ from: "beute", can: true, reason: "", action: { type: "tour.nehmen", ids: [item.id] } })
        if (v.loot.items.length) out.push({ from: "beute", can: true, reason: "", action: { type: "tour.nehmen", alles: true } })
    }
    if (v.phase === "ort" && v.spot.open && v.spot.foes.length) out.push({ from: "kampf", can: true, reason: "", action: { type: "tour.kampf" } })
    return out
}

export function endBattle(state, result) {
    const b = JSON.parse(JSON.stringify(state.battle)), how = result === "sieg" ? "besiegt" : "entkommen"
    for (const u of b.units) if (u.side === 1 && result !== "niederlage") b.fallen.push({ id: u.kind, lv: u.lv, elite: u.elite, how, extra: !!u.mem.extra, by: how === "besiegt" ? "held" : "andere" })
    if (result === "sieg") { for (const w of b.wait) b.fallen.push({ id: w.id, lv: w.lv, elite: Array.isArray(w.elite) ? w.elite : [], how, extra: !!w.extra, by: "held" }); b.wait = [] }
    if (result !== "niederlage") b.units = b.units.filter(u => u.side !== 1)
    else b.units[0].hp = 0
    b.result = result
    b.turn = "ende"
    return Object.assign({}, state, { battle: b })
}
function fightMove(state, r, how) {
    const b = state.battle
    if (b.turn !== "held") { const step = enemyStep(b); return { type: "tour.gegner", battle: step.battle, items: step.items } }
    if (how.flee && chance(r, how.flee) && !fleeView(b).reason) return { type: "tour.zug", action: { type: "flucht" } }
    if (how.wild && chance(r, how.wild)) return { type: "tour.zug", action: { type: "ende" } }
    return { type: "tour.zug", action: choose(b, how.style) }
}
export function decide(state, r, how) {
    const trip = state.trip, v = tripView(state)
    if (trip.phase === "kampf") return state.battle.result ? { type: "tour.weiter" } : fightMove(state, r, how)
    if (trip.phase === "beute") {
        const over = v.bag.over
        if (over) { const item = trip.items.filter(one => trip.own.indexOf(one.id) < 0 && !one.fav)[0] || trip.items.filter(one => !one.fav)[0]; if (item) return { type: chance(r, 50) ? "tour.zerlegen" : "tour.liegenlassen", id: item.id } }
        const fits = v.loot.items.filter(one => !one.tooHeavy)
        if (fits.length) return { type: "tour.nehmen", ids: [fits[0].id] }
        if (v.loot.items.length && chance(r, 50)) return { type: "tour.zerlegen", id: v.loot.items[0].id }
        return { type: "tour.weiter" }
    }
    const heal = (v.belt || []).filter(one => one.can && /Lebenspunkte|Strahlung/.test(one.effect))[0]
    if (heal && v.hero.hp < v.hero.hpMax * 0.6 && chance(r, 80)) return heal.action
    if (trip.phase === "weg") return pick(r, v.next.filter(one => one.can)).action
    const spot = v.spot
    if (!spot.open) return spot.leave.action
    if (spot.puzzle && chance(r, how.solve === undefined ? 90 : how.solve)) return { type: "tour.raetsel", move: solvePuzzle(trip.spot.puzzle)[0] }
    const list = spot.options.filter(one => one.can), sure = how.bold && spot.foes.length ? list.filter(one => one.id === "kampf") : how.calm && spot.foes.length ? list.filter(one => one.id === "umgehen" || one.id === "kampf").slice(-1) : null
    if (spot.leave.can && (!list.length || chance(r, how.skip === undefined ? 10 : how.skip)) || (spot.kind === "haendler" && chance(r, 50))) return spot.leave.action
    return pick(r, sure && sure.length ? sure : list).action
}
export function travel(state, r, how, watch) {
    let now = state, steps = 0
    const items = []
    while (now.trip && now.trip.phase !== "ende") {
        if (how.short !== undefined && now.battle && !now.battle.result) now = endBattle(now, chance(r, how.short) ? "sieg" : "flucht")
        if (steps++ > 4000) throw new Error("Does not get home: " + now.trip.region + " " + now.trip.phase)
        const action = decide(now, r, how), done = apply(now, action)
        if (!done.ok) throw new Error("Rejected: " + JSON.stringify(action).slice(0, 200) + " " + done.error)
        if (watch) watch(now, action, done)
        for (const one of done.items) items.push(one)
        now = done.state
    }
    return { state: now, steps, items }
}
