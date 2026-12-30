// The whole game in one place: new life, execute an action, check, describe briefly.
//   newGame({ name, face, origin, attrs, difficulty }, seed) → state
//   apply(state, action) → { ok: true, state, items } | { ok: false, error }      items with note: true belong at the foot of every page
//   check(state) → "" | reason      never throws, for everything that comes from disk
//   mend(state) → state | null      whatever is intact in a rejected life, never throws
import { isWhole, perform, plural, thousands } from "./kern.mjs"
import { DIFFICULTY } from "./balance/grund.mjs"
import { newBase } from "./data/basis.mjs"
import { region } from "./data/gebiete.mjs"
import { CHAPTERS } from "./data/geschichte.mjs"
import { checkItem } from "./gegenstand.mjs"
import * as Hero from "./held.mjs"
import * as Bag from "./inventar.mjs"
import * as Craft from "./handwerk.mjs"
import * as Base from "./basis.mjs"
import * as Trade from "./handel.mjs"
import * as Quests from "./missionen.mjs"
import * as Tour from "./tour.mjs"
import { addNews, checkChronicle, collect, newChronicle, settle } from "./erfolge.mjs"
import { offerOf } from "./wegkarte.mjs"

export const VERSION = 1
const TABLE = Object.assign({}, Hero.ACTIONS, Bag.ACTIONS, Craft.ACTIONS, Base.ACTIONS, Trade.ACTIONS, Quests.ACTIONS, Tour.ACTIONS)
export const ACTION_NAMES = Object.keys(TABLE)

// ---- New life

export function newGame(wish, seed) {
    const d = {
        v: VERSION, seed: seed >>> 0, rng: seed >>> 0, nextId: 1, day: 1, seconds: 0, difficulty: DIFFICULTY.some(one => one.id === wish.difficulty) ? wish.difficulty : "normal",
        hero: null, stash: { items: [], loadouts: [null, null, null] }, goods: null, base: newBase(), world: Tour.newWorld(), trade: {}, quests: null, trip: null, battle: null, chronicle: newChronicle(), news: []
    }
    d.hero = Hero.newHero(d, wish)
    d.goods = Hero.startGoods(d.hero.origin)
    d.stash.items = Hero.startItems(d, d.hero.origin)
    Quests.beginQuests(d)
    collect(d)
    addNews(d, "beginn", "Das Funkgerät in Posten 9 hat geknackt. Bis heute war es still.")
    return d
}

// ---- Actions

// Messages that should not be missed on any page
// A new chapter has its own page, with the name as the title
const NOTED = ["stufe", "erfolg", "geschichte", "ende", "rang", "forschung"]
const isNoted = one => NOTED.indexOf(one.kind) >= 0 || one.kind === "auftrag" && one.state === "fertig"
export function apply(state, action) {
    const done = perform(TABLE, state, action)
    if (!done.ok) return done
    const told = settle(state, done.state, done.items)
    return { ok: true, state: told.state, items: told.items.map(one => isNoted(one) ? Object.assign({}, one, { note: true }) : one) }
}
export const tick = (state, seconds) => Object.assign({}, state, { seconds: state.seconds + seconds })

// ---- Where this life stands

export const isHarsh = state => state.difficulty === "unerbittlich"
export const isOver = state => isHarsh(state) && !state.trip && !state.battle && state.hero.hp <= 0
export const placeOf = state => state.battle ? "kampf" : state.trip ? "tour" : isOver(state) ? "ende" : "basis"
export const placeText = state => state.battle ? "Im Kampf, " + region(state.battle.region).name : state.trip ? "Unterwegs, " + region(state.trip.region).name : isOver(state) ? "Gefallen" : "Posten 9"

const chapterText = state => state.quests.main.done ? "Geschichte beendet" : "Kapitel " + Math.min(state.quests.main.chapter, CHAPTERS.length)
// For the game library: public, therefore without twists of the story. At most 110 characters
export const summaryOf = state => [chapterText(state), "Tag " + thousands(state.day), placeText(state), state.hero.name + ", Stufe " + state.hero.level].join(" · ")
// One sentence for the Memory Book
export function lifeText(state) {
    const stats = state.chronicle.stats, wins = stats.siege || 0, bosses = stats.bosse || 0
    return "Gefallen am " + state.day + ". Tag nach " + plural(wins, "gewonnenen Kampf", "gewonnenen Kämpfen") + (bosses ? ", darunter " + plural(bosses, "Endgegner", "Endgegner") : "") + ". Der Kaffee in Posten 9 war noch warm."
}
// Stamps on the tabs: where something is waiting for you
export function tabMarks(state) {
    const hero = state.hero, points = hero.attrPoints + hero.talentPoints + hero.masteryPoints, ready = state.quests.active.filter(one => one.state === "fertig").length + (Quests.storyReady(state) ? 1 : 0), out = {}
    if (points) out.charakter = points > 99 ? "99" : String(points)
    if (ready) out.journal = String(ready)
    if (!state.trip && offerOf(state)) out.karte = "1"
    return out
}

// ---- Checking

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
function reasonOf(state) {
    if (!isMap(state) || state.v !== VERSION) return "Kein Spielstand dieser Fassung"
    if (!isWhole(state.seed, 0, 4294967295) || !isWhole(state.rng, 0, 4294967295) || !isWhole(state.nextId, 1, 1e9) || !isWhole(state.day, 1, 1e6) || !isWhole(state.seconds, 0, 1e10)) return "Zähler ausserhalb der Grenzen"
    if (!DIFFICULTY.some(one => one.id === state.difficulty)) return "Unbekannte Schwierigkeit"
    const hero = Hero.checkHero(state.hero)
    if (hero) return hero
    if (!isMap(state.stash) || !Array.isArray(state.stash.items) || state.stash.items.some(one => checkItem(one))) return "Lager unlesbar"
    const reason = Bag.checkLoadouts(state.stash.loadouts) || Craft.checkGoods(state.goods) || Base.checkBase(state.base) || Tour.checkWorld(state.world) || Trade.checkTrade(state.trade) || Quests.checkQuests(state) || Tour.checkTrip(state) || checkChronicle(state)
    if (reason) return reason
    // With the first radio message Rosthain opens. Without an open region you could never get out of Post 9
    if (!Object.keys(state.world.regions).some(id => state.world.regions[id].open)) return "Kein Gebiet auf der Karte"
    // Every id only once, otherwise a piece could be sold twice
    const seen = {}
    const take = item => {
        if (!item) return true
        if (seen[item.id] || item.id >= state.nextId) return false
        seen[item.id] = true
        return item.k !== "w" || Object.keys(item.mods).every(slot => take(item.mods[slot]))
    }
    return state.stash.items.every(take) && Object.keys(state.hero.equip).every(slot => take(state.hero.equip[slot])) && (!state.trip || state.trip.items.every(take)) ? "" : "Ein Gegenstand kommt doppelt vor"
}
export function check(state) {
    try { return reasonOf(state) } catch (e) { return "Spielstand unlesbar" }
}
// A life does not depend on a single unknown piece: it is dropped, an unreadable expedition ends in Post 9, unreadable trade starts anew. null: cannot be saved this way
export function mend(state) {
    try {
        const equip = {}, known = one => !checkItem(one)
        for (const slot of Object.keys(state.hero.equip)) equip[slot] = state.hero.equip[slot] && known(state.hero.equip[slot]) ? state.hero.equip[slot] : null
        const next = Object.assign({}, state, { hero: Object.assign({}, state.hero, { equip }), stash: Object.assign({}, state.stash, { items: state.stash.items.filter(known) }) })
        if (Trade.checkTrade(next.trade)) next.trade = {}
        if (Tour.checkTrip(next)) Object.assign(next, { trip: null, battle: null })
        return check(next) ? null : next
    } catch (e) { return null }
}
