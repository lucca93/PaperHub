// Saves of WASTELAND for the UI tests. All are created with the real rules, none is put together by hand.
import { apply, newGame } from "../../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { heroStats, heroView, slotsFor, treeView } from "../../../modules/ch.paperhub.oedland/rules/held.mjs"
import { itemName, makeGear, makeWeapon, rollItem } from "../../../modules/ch.paperhub.oedland/rules/gegenstand.mjs"
import { detailView } from "../../../modules/ch.paperhub.oedland/rules/inventar.mjs"
import { WEAPONS, weapon } from "../../../modules/ch.paperhub.oedland/rules/data/waffen.mjs"
import { AFFIXES, LEGENDS, UNIQUES } from "../../../modules/ch.paperhub.oedland/rules/data/besonderes.mjs"
import { traderView } from "../../../modules/ch.paperhub.oedland/rules/handel.mjs"
import { offerOf } from "../../../modules/ch.paperhub.oedland/rules/wegkarte.mjs"
import { FOES } from "../../../modules/ch.paperhub.oedland/rules/data/gegner.mjs"
import { SPECIALS, region } from "../../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { EQUIP, GEAR, MATS, gear } from "../../../modules/ch.paperhub.oedland/rules/data/ausruestung.mjs"
import { refreshBoard } from "../../../modules/ch.paperhub.oedland/rules/missionen.mjs"
import { award, collect } from "../../../modules/ch.paperhub.oedland/rules/erfolge.mjs"
import { tripView } from "../../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { decide, endBattle, makeLife } from "../../../tools/oedland/tourspieler.mjs"

export const LONG = "WWWWWWWWWWWWWW"                 // widest permitted name

export function must(state, action) {
    const done = apply(state, action)
    if (!done.ok) throw new Error(JSON.stringify(action).slice(0, 160) + ": " + done.error)
    return done.state
}
export const change = (state, edit) => { const d = copy(state); edit(d); return d }

// first morning: the opening has been read
export const early = () => must(newGame({ name: "Wanda", face: "h_3", origin: "kurier", difficulty: "normal" }, 5), { type: "mission.lesen" })

// Mid-game, with a full store. wish: { level, name, chapter, more: number of finds, rooms: level, open, style }
export function rich(wish) {
    const how = Object.assign({ level: 14, name: "Wanda", chapter: 3, more: 46, rooms: 2, open: ["rosthain", "kraehenwald", "gleis7", "salz", "eisenmund", "halmen"], style: "gewehr", day: 17 }, wish)
    return change(makeLife(77, { level: how.level, open: how.open, style: how.style, difficulty: how.difficulty || "normal" }), d => {
        d.hero.name = how.name
        d.hero.face = "h_3"
        d.day = how.day
        d.seconds = 7200
        for (let i = 0; i < how.more; i++) d.stash.items.push(rollItem(d, { lv: Math.max(1, how.level - 2 + i % 4), luck: 60 }))
        for (const id of Object.keys(d.base.rooms)) d.base.rooms[id] = Math.min(how.rooms, id === "generator" ? 4 : 3)
        for (const one of MATS) if (one.from <= how.level) d.goods.mats[one.id] = 40
        d.goods.money = 1284
        d.hero.hp = Math.round(heroStats(d).hpMax * 0.72)
        d.hero.belt[0] = { id: "binde", n: 2 }
        d.hero.belt[1] = { id: "splitter", n: 1 }
        d.quests.main = { chapter: how.chapter, step: 1, progress: 0, done: false, read: true }
        for (const id of ["rosthain", "gleis7"]) if (d.world.regions[id]) { d.world.regions[id].runs = 3; d.world.regions[id].wins = 2 }
        d.world.regions.rosthain.boss = 1
        d.world.regions.rosthain.stage = 2
        refreshBoard(d)
        for (const id of ["besiegt", "kaempfe", "siege", "funde", "etappen"]) d.chronicle.stats[id] = 100 + id.length
        d.chronicle.found.enemies = { aschhund: 44, pluenderer: 31, kehrdrohne: 22, rostschuetzin: 18 }
        d.chronicle.notes = ["n_1", "n_2"]
        collect(d)
        award(d, [])
    })
}

// In every slot and in the store the items with the longest names the game can form. turn: 0 = longest, 1 = second longest
export function wordy(state, turn) {
    return change(state, d => {
        const all = [], form = item => item.k === "w" ? weapon(item.base) : gear(item.base)
        const kindOf = (k, base) => k === "w" ? "w" : base.slot === "zub" ? "z" : "g"
        const forms = WEAPONS.map(one => ({ k: "w", base: one })).concat(GEAR.map(one => ({ k: "g", base: one })))
        for (const one of forms) {
            const make = one.k === "w" ? makeWeapon : makeGear, kind = kindOf(one.k, one.base)
            for (const more of AFFIXES) if (more.on === kind && !(more.only && more.only.indexOf(one.base.cls) < 0)) { const item = make(d, { base: one.base.id, lv: 45, rar: 1 }); item.aff = [[more.id, more.lo]]; all.push(item) }
            for (const more of LEGENDS) if (more.on === kind) { const item = make(d, { base: one.base.id, lv: 45, rar: 4 }); item.leg = more.id; all.push(item) }
        }
        for (const one of UNIQUES) all.push((one.kind === "w" ? makeWeapon : makeGear)(d, { uq: one.id, lv: 45 }))
        all.sort((a, b) => itemName(b).length - itemName(a).length || a.id - b.id)
        const taken = {}
        const next = slot => { const found = all.filter(one => slotsFor(one).indexOf(slot) >= 0 && !taken[form(one).id])[turn]; taken[form(found).id] = true; return found }
        for (const slot of EQUIP) d.hero.equip[slot] = next(slot)
        for (const slot of EQUIP) d.stash.items.push(next(slot))
        d.hero.hp = 40
    })
}

// On a day on which this trader is there and deals with you
export function visited(state, id) {
    for (let day = state.day; day < state.day + 30; day++) { const d = change(state, one => { one.day = day }), view = traderView(d, id); if (view && view.open) return d }
    throw new Error("Nie da: " + id)
}

// before the last decision of the main story
export const finale = () => change(rich({ level: 36, chapter: 7, rooms: 3, open: ["rosthain", "kraehenwald", "gleis7", "salz", "eisenmund", "halmen", "dornwall", "glasfelder", "graupass", "morgenrot", "tiefenruh", "nadel"] }), d => { d.quests.main.step = 4; d.quests.run.main = [] })
// on the way at a place of the desired kind
export function spot(state, kind, seed, region) {
    const now = change(must(state, { type: "tour.start", region: region || "gleis7", stage: 1 }), d => {
        d.rng = seed || 7
        for (const row of d.trip.layers.slice(0, -1)) for (const one of row) { one.kind = kind; one.hide = 0 }
    })
    return must(now, { type: "tour.weg", to: 0 })
}
export function fight(state, seed, region) {
    const at = change(spot(state, "kampf", seed, region), d => { d.trip.spot.fight.locked = true; d.trip.spot.fight.ambush = null })
    return must(at, { type: "tour.kampf" })
}
// fight against particular opponents: list(lv) returns [{ id, lv, elite }]
export function against(state, seed, area, list) {
    const at = change(spot(state, "kampf", seed, area), d => { const fight = d.trip.spot.fight; fight.enemies = list(fight.enemies[0].lv); fight.locked = true; fight.ambush = null })
    return must(at, { type: "tour.kampf" })
}
export const boss = (state, seed, area) => against(state, seed, area, lv => [{ id: region(area).boss, lv, elite: null }])
export const foeKinds = FOES.map(one => one.id)
export const bossKinds = FOES.filter(one => one.boss).map(one => one.id)
// final boss with two additions and everything that can be inflicted on it in the fight
export const burdened = id => change(against(rich(), 5, "halmen", () => [{ id, lv: 40, elite: null }]), d => {
    const foe = d.battle.units.filter(one => one.kind === id)[0]
    foe.elite = ["gepanzert", "geladen"]
    foe.status = { blut: 188, brand: 188, gift: 188, frost: 2, blind: 2, mark: 2 }
})
// a day on which exactly this special expedition is offered
export function offered(id, wish) {
    for (let day = 3; day < 400; day++) { const state = rich(Object.assign({}, wish, { day })), offer = offerOf(state); if (offer && offer.special === id) return state }
    throw new Error("Nie angeboten: " + id)
}
export const specialKinds = SPECIALS.map(one => one.id)
export const ended = (state, seed, result) => endBattle(fight(state, seed), result)
export const won = (state, seed) => must(endBattle(fight(state, seed), "sieg"), { type: "tour.weiter" })
export const lost = (state, seed) => must(endBattle(fight(state, seed), "niederlage"), { type: "tour.weiter" })
export function puzzle(state, kind) {
    for (let seed = 1; seed < 400; seed++) { const now = spot(state, "raetsel", seed * 13); if (now.trip.spot.puzzle && now.trip.spot.puzzle.kind === kind) return now }
    throw new Error("Kein Rätsel dieser Art: " + kind)
}
// on the way, after a few stages
export function under(state, steps) {
    let now = must(state, { type: "tour.start", region: "rosthain", stage: 1 })
    const r = { rng: 5 }
    for (let guard = 0; guard < 300 && !(now.trip.phase === "weg" && now.trip.steps >= steps); guard++) now = now.battle && !now.battle.result ? endBattle(now, "sieg") : must(now, decide(now, r, { short: 100, solve: 100 }))
    return now
}
export function home(state) {
    let now = must(state, { type: "tour.start", region: "rosthain", stage: 1 })
    const r = { rng: 9 }
    for (let guard = 0; guard < 400 && now.trip.phase !== "ende"; guard++) now = now.battle && !now.battle.result ? endBattle(now, "sieg") : must(now, decide(now, r, { short: 100, solve: 100 }))
    return now
}
// main story: the last step of the first chapter is done, completing it opens the second
export const chapterEnd = () => change(rich(), d => { d.quests.main = { chapter: 1, step: 5, progress: 0, done: false, read: true }; d.quests.run.main = []; d.world.regions.kraehenwald.boss = 1 })
// with the real rules, as many abilities learned as possible: in every tree the cheapest first
export function skilled() {
    let now = change(rich({ level: 45, chapter: 8, open: null }), d => { d.hero.talents = {}; d.hero.talentPoints = 44 })
    for (let most = 1; most < 4; most++) for (const tree of heroView(now).trees.map(one => one.id)) for (;;) {
        const all = treeView(now, tree).talents, want = all.filter(one => one.ability && !one.rank)[0]
        if (all.filter(one => one.ability && one.rank).length >= most || !want) break
        const need = id => { const one = all.find(each => each.id === id); return one.rank ? [] : [one].concat(...one.needs.map(need)) }
        const next = need(want.id).find(one => one.can) || all.find(one => one.can)
        if (!next) break
        now = must(now, { type: "held.talent", id: next.id })
    }
    return now
}
// escort: there is something on the field that the opponents want
export const guarded = () => must(change(spot(rich(), "kampf", 3), d => { const fight = d.trip.spot.fight; fight.goal = { kind: "halten", rounds: 5, ward: "wagen" }; fight.locked = true; fight.ambush = null }), { type: "tour.kampf" })
// eight rare items on the ground, all legendary
export const spoils = () => change(won(rich(), 3), d => { d.trip.spot.loot.items = [1, 2, 3, 4, 5, 6, 7, 8].map(i => makeWeapon(d, { base: WEAPONS[i * 3].id, lv: 14, rar: 4 })) })
// all unique items, as the item page describes them
export function uniques() {
    const all = change(rich(), d => { d.stash.items = UNIQUES.map(one => (one.kind === "w" ? makeWeapon : makeGear)(d, { uq: one.id, lv: 45 })) })
    return all.stash.items.map(one => detailView(all, { id: one.id, slot: "" }).item)
}
// exactly n identical weapons in the store and nothing else
export const armoury = n => visited(change(rich(), d => { d.stash.items = []; for (let i = 0; i < n; i++) d.stash.items.push(makeWeapon(d, { base: WEAPONS[0].id, lv: 10, rar: 0 })) }), "oda")
export const puzzleKinds = ["schalter", "rohre", "schloss"]
export { tripView }
