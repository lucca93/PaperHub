// Checks saved expeditions and the state of the world. Both functions return "" or the reason and never throw.
// Whatever gets through here can be processed by actions and views. That is why every view is computed once at the end.
import { isWhole } from "./kern.mjs"
import { LV_MAX } from "./balance/grund.mjs"
import { LOOT, STAGE_MAX } from "./balance/tour.mjs"
import { USES, mat, use } from "./data/ausruestung.mjs"
import { ammoOf } from "./data/waffen.mjs"
import { cache, region, special } from "./data/gebiete.mjs"
import { event } from "./data/ereignisse.mjs"
import { note } from "./data/notizen.mjs"
import { plan } from "./data/plaene.mjs"
import { foe } from "./data/gegner.mjs"
import { wardOf } from "./data/faehigkeiten.mjs"
import { checkItem } from "./gegenstand.mjs"
import { checkGoods } from "./handwerk.mjs"
import { checkBattle } from "./kampf.mjs"
import { checkPuzzle } from "./raetsel.mjs"
import { endView, tripView } from "./touransicht.mjs"
import { isZone } from "./wegkarte.mjs"

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
const isText = value => typeof value === "string" && value.length < 2000
const isPart = (value, lo, hi) => typeof value === "number" && value >= lo && value <= hi
const KINDS = ["kampf", "elite", "fund", "ereignis", "raetsel", "haendler", "rast", "versteck", "boss", "ziel"], SPOTS = ["kampf", "fund", "ereignis", "raetsel", "haendler", "rast", "versteck", "ziel"], PHASES = ["weg", "ort", "kampf", "beute", "ende"]
const isAmounts = (table, known) => isMap(table) && Object.keys(table).every(id => !!known(id) && isWhole(table[id], 0, 1e9))

export function checkWorld(world) {
    try {
        if (!isMap(world) || !isMap(world.regions) || !isMap(world.flags)) return "Zustand der Welt fehlt"
        if (!isWhole(world.zone, 0, 9999)) return "Tiefe der Grauzone unlesbar"
        for (const id of Object.keys(world.regions)) {
            const one = world.regions[id]
            if (!region(id) || !isMap(one) || typeof one.open !== "boolean") return "Unbekanntes Gebiet"
            for (const key of ["runs", "wins", "boss", "stage", "best"]) if (!isWhole(one[key], 0, key === "boss" && !isZone(id) ? STAGE_MAX : 1e6)) return "Gebiet «" + region(id).name + "» unlesbar"
            if (one.gone !== undefined && !(isMap(one.gone) && isWhole(one.gone.day, 1, 1e6) && Array.isArray(one.gone.at) && one.gone.at.length <= 60 && one.gone.at.every(at => /^\d\.\d$/.test(at)))) return "Gebiet «" + region(id).name + "» unlesbar"
        }
        for (const id of Object.keys(world.flags)) { const value = world.flags[id]; if (!(typeof value === "boolean" || isPart(value, -1e9, 1e9) || (typeof value === "string" && value.length < 80))) return "Merker unlesbar" }
        return ""
    } catch (error) { return "Zustand der Welt unlesbar" }
}

// Levels as far as in the fight itself (kampfpruefung.mjs): a save with enemies just above LV_MAX is playable and must not count as damaged
const isFoes = list => Array.isArray(list) && list.length <= 12 && list.every(one => isMap(one) && !!foe(one.id) && foe(one.id).id === one.id && isWhole(one.lv, 1, 999) && (one.elite === null || typeof one.elite === "boolean" || Array.isArray(one.elite)))
const isFight = one => isMap(one) && isFoes(one.enemies) && one.enemies.length > 0 && [null, "held", "gegner"].indexOf(one.ambush) >= 0 && Object.prototype.hasOwnProperty.call(LOOT, one.drop) && typeof one.locked === "boolean" && isMap(one.cls) && (one.win === null || isMap(one.win)) && (one.goal === null || (isMap(one.goal) && isWhole(one.goal.rounds, 0, 99) && (one.goal.ward === undefined || !!wardOf(one.goal.ward))))
const isLoot = one => isMap(one) && isText(one.title) && isText(one.text) && Array.isArray(one.items) && one.items.every(item => !checkItem(item)) && isWhole(one.money, 0, 1e9) && isAmounts(one.mats, mat) && isAmounts(one.ammo, ammoOf) && isAmounts(one.uses, use) && (one.plan === null || !!plan(one.plan)) && (!one.note || !!note(one.note))
const isResult = one => one === null || (isMap(one) && isText(one.text) && Array.isArray(one.lines) && one.lines.every(isText) && (one.note === null || !!note(one.note)))
const isWare = one => isMap(one) && isWhole(one.price, 1, 1e8) && isWhole(one.n, 1, 99) && typeof one.sold === "boolean" && (one.item ? !checkItem(one.item) : USES.some(each => each.id === one.use))
// deep: a location can have at most two more behind it
function wrongSpot(spot, deep) {
    if (!isMap(spot) || SPOTS.indexOf(spot.kind) < 0 || !isText(spot.title) || !isText(spot.scene) || !isText(spot.text) || typeof spot.open !== "boolean" || !Array.isArray(spot.tried) || !isResult(spot.result)) return "Ort unlesbar"
    if (spot.fight !== null && !isFight(spot.fight)) return "Gegner am Ort unlesbar"
    if (spot.loot !== null && !isLoot(spot.loot)) return "Beute am Ort unlesbar"
    if (spot.puzzle !== null && checkPuzzle(spot.puzzle)) return checkPuzzle(spot.puzzle)
    if (spot.kind === "raetsel" && !spot.puzzle) return "Rätsel fehlt"
    if (spot.kind === "ereignis" && !event(spot.event)) return "Unbekanntes Ereignis"
    if (spot.kind === "fund" && !cache(spot.cache)) return "Unbekannter Fundort"
    if (spot.kind === "haendler" && !(Array.isArray(spot.wares) && spot.wares.every(isWare))) return "Ware unlesbar"
    if (spot.kind === "kampf" && spot.open && !spot.fight) return "Gegner fehlen"
    return spot.then ? deep > 2 ? "Orte ohne Ende" : wrongSpot(spot.then, deep + 1) : ""
}
function wrongMission(one, trip) {
    if (one === null) return ""
    return isMap(one) && (one.id === "haupt" || isWhole(one.id, 1, 1e9)) && isText(one.title) && isText(one.place) && isText(one.text) && isText(one.scene) && one.region === trip.region && ["kampf", "fund", "raetsel"].indexOf(one.task) >= 0 && typeof one.done === "boolean" && (one.fight === null || (isMap(one.fight) && Array.isArray(one.fight.enemies) && one.fight.enemies.every(each => isMap(each) && !!foe(each.id)))) ? "" : "Auftrag unterwegs unlesbar"
}
function wrongWay(trip) {
    if (!Array.isArray(trip.layers) || trip.layers.length < 2 || trip.layers.length > 12) return "Wegkarte fehlt"
    for (let e = 0; e < trip.layers.length; e++) {
        const row = trip.layers[e], after = trip.layers[e + 1]
        if (!Array.isArray(row) || !row.length || row.length > 5) return "Wegkarte unlesbar"
        for (const node of row) {
            if (!isMap(node) || KINDS.indexOf(node.kind) < 0 || !isText(node.place) || !Array.isArray(node.next) || typeof node.known !== "boolean" || !isWhole(node.hide, 0, 999)) return "Wegkarte unlesbar"
            if (after ? !node.next.length || !node.next.every(i => isWhole(i, 0, after.length - 1)) : node.next.length > 0) return "Wegkarte führt ins Leere"
            if (node.hold) { const wrong = wrongSpot(node.hold, 0); if (wrong || !node.hold.fight) return wrong || "Gegner am Ort unlesbar" }
        }
    }
    for (const at of [trip.at, trip.from]) if (at !== null && !(Array.isArray(at) && isWhole(at[0], 0, trip.layers.length - 1) && isWhole(at[1], 0, trip.layers[at[0]].length - 1))) return "Standort unlesbar"
    return ""
}
function wrongEnd(end) {
    if (!isMap(end) || ["zurueck", "sieg", "niederlage"].indexOf(end.outcome) < 0 || !Array.isArray(end.items) || !isMap(end.lost) || !Array.isArray(end.lost.items) || !isMap(end.yield)) return "Bilanz unlesbar"
    const home = end.yield
    if (!isWhole(home.money, 0, 1e9) || !isAmounts(home.mats, mat) || !isAmounts(home.ammo, ammoOf) || !isAmounts(home.uses, use) || !isPart(home.hp, 0, 1e6) || !isPart(home.rad, 0, 1e6)) return "Lieferung unlesbar"
    return isWhole(end.money, 0, 1e9) && isWhole(end.xp, 0, 1e9) && isWhole(end.steps, 0, 1e6) && isAmounts(end.mats, mat) && isAmounts(end.ammo, ammoOf) && isAmounts(end.uses, use) ? "" : "Bilanz unlesbar"
}
// Loot on the ground and goods on the cart count as items: every id only once, otherwise a piece could be taken along twice
function isTwice(state) {
    const seen = {}
    const take = item => {
        if (!item) return true
        if (seen[item.id] || item.id >= state.nextId) return false
        seen[item.id] = true
        return item.k !== "w" || Object.keys(item.mods).every(slot => take(item.mods[slot]))
    }
    const trip = state.trip, lying = []
    for (let spot = trip.spot; spot; spot = spot.then) { if (spot.loot) for (const item of spot.loot.items) lying.push(item); if (spot.wares) for (const ware of spot.wares) if (ware.item && !ware.sold) lying.push(ware.item) }
    return !(lying.every(take) && trip.items.every(take) && state.stash.items.every(take) && Object.keys(state.hero.equip).every(slot => take(state.hero.equip[slot])))
}
function reasonOf(state) {
    const trip = state.trip
    if (trip === null) return state.battle === null ? "" : "Kampf ohne Expedition"
    if (!isMap(trip) || !region(trip.region)) return "Expedition in ein unbekanntes Gebiet"
    // Legs and fights are open-ended: whoever flees at the first location and comes back collects any number of them
    if (!isWhole(trip.stage, 1, isZone(trip.region) ? 9999 : STAGE_MAX) || !isWhole(trip.lv, 1, LV_MAX) || !isWhole(trip.level, 1, LV_MAX) || !isWhole(trip.seed, 0, 4294967295) || !isWhole(trip.steps, 0, 1e6) || !isWhole(trip.xp, 0, 1e9)) return "Zähler der Expedition ausserhalb der Grenzen"
    for (const key of ["fights", "calm", "alarm"]) if (!isWhole(trip[key], 0, 1e6)) return "Zähler der Expedition ausserhalb der Grenzen"
    if (trip.special !== null && !special(trip.special)) return "Unbekannte Sonderexpedition"
    if (!Array.isArray(trip.items) || trip.items.some(one => checkItem(one))) return "Rucksack unlesbar"
    if (!Array.isArray(trip.own) || !Array.isArray(trip.seen) || !Array.isArray(trip.belt) || trip.belt.some(id => id !== null && !use(id)) || !isMap(trip.saved) || !isText(trip.opened)) return "Merker der Expedition unlesbar"
    if (!Array.isArray(trip.log) || !trip.log.every(one => isMap(one) && isText(one.text))) return "Tagebuch unlesbar"
    if (isTwice(state)) return "Ein Gegenstand kommt unterwegs doppelt vor"
    const wrong = checkGoods(trip.goods) || wrongMission(trip.mission, trip) || wrongWay(trip)
    if (wrong) return wrong
    if (PHASES.indexOf(trip.phase) < 0) return "Unbekannter Abschnitt der Expedition"
    if ((trip.phase === "kampf") !== (state.battle !== null)) return state.battle ? "Kampf ohne Ort" : "Der Kampf fehlt"
    if (trip.phase === "ende") return wrongEnd(trip.end)
    if (trip.phase === "weg") return trip.spot === null ? trip.at && trip.at[0] === trip.layers.length - 1 ? "Der Weg ist schon zu Ende" : "" : "Ort und Weg zugleich"
    if (!trip.at) return "Standort fehlt"
    const place = wrongSpot(trip.spot, 0)
    if (place) return place
    if (trip.phase === "beute" && !trip.spot.loot) return "Beute fehlt"
    if (trip.phase === "kampf") return !trip.spot.fight ? "Gegner fehlen" : checkBattle(state.battle) || (state.battle.region === trip.region ? "" : "Kampf in einem anderen Gebiet")
    return ""
}
export function checkTrip(state) {
    try {
        const reason = reasonOf(state)
        if (reason || !state.trip) return reason
        if (state.trip.phase === "ende") endView(state); else tripView(state)
        return ""
    } catch (error) { return "Expedition unlesbar" }
}
