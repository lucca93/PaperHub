// Statistics, achievements, collection, news. Texts in data/erfolge.mjs, numbers in balance/auftrag.mjs.
//
// For spiel.mjs, one call after every successful action is enough:
//   settle(before, state, items) → { state, items }     before: state before the action, state and items: result of perform()
// It calls onEvent from missionen.mjs, counts, extends the collection, awards achievements and writes news. It modifies neither of the two states.
// Sections in which nothing has changed keep their object identity. items are the old messages, followed by the new ones.
// Individually, on a draft: countEvent(d, event) counts in d.chronicle · collect(d) extends d.chronicle.found · award(d, out) awards achievements (changes chronicle, goods) · addNews(d, kind, text)
//
// Counting happens only here. Other domains call count() at most for counters of their own that are not listed here.
// Evaluated messages: besiegt, kampfende { result, rounds, boss, used, hits, foes, hp }, heimkehr, beute, raetsel { ok }, ereignis, notiz { id }, zerlegt { n }, hergestellt { item, n },
//   verbunden, gehoben { n }, veredelt, kauf { money }, verkauf { money }, lohn { money }, auftrag { state: "weg" }. Fields are listed in the header of missionen.mjs and below at COUNT.
// Own message: { kind: "erfolg", id, name, reward: [{ id, text }], text }
import { clamp, copy, isWhole, thousands } from "./kern.mjs"
import { FEAT_GIFT, FEAT_GROUP, FEAT_KNAPP, FEAT_PAY, FEAT_RASCH, NEWS_MAX, QUEST_KINDS, REP_RANKS } from "./balance/auftrag.mjs"
import { DAY_STEPS } from "./balance/basis.mjs"
import { EQUIP, GEAR, USES, matWord } from "./data/ausruestung.mjs"
import { WEAPONS, weaponClass } from "./data/waffen.mjs"
import { MODS } from "./data/module.mjs"
import { RARITIES, UNIQUES } from "./data/besonderes.mjs"
import { FOES, foe, isBoss } from "./data/gegner.mjs"
import { REGIONS } from "./data/gebiete.mjs"
import { NOTES } from "./data/notizen.mjs"
import { ROOMS, stageOf } from "./data/basis.mjs"
import { PROJECTS } from "./data/forschung.mjs"
import { talent } from "./data/talente.mjs"
import { CHAPTERS } from "./data/geschichte.mjs"
import { SERIES, questKind } from "./data/auftraege.mjs"
import { FACTIONS } from "./data/fraktionen.mjs"
import { COUNTERS, COUNTER_GROUPS, FEATS, FEAT_GROUPS, feat } from "./data/erfolge.mjs"
import { masteryEarned } from "./held.mjs"
import { hears, isElite, onEvent, quoted, repRank, seriesAt, storyNow, storyReady } from "./missionen.mjs"

const own = (table, id) => Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null

export const newChronicle = () => ({ stats: {}, found: { weapons: {}, mods: {}, gear: {}, uniques: {}, enemies: {}, uses: {} }, feats: {}, notes: [] })

// ---- Counting

export function count(d, id, n) {
    const stats = d.chronicle.stats
    stats[id] = (stats[id] || 0) + (n === undefined ? 1 : n)
}
const numberOf = (state, id) => state.chronicle.stats[id] || 0
const COUNT = {
    besiegt(d, e) {
        const one = foe(e.enemy)
        if (!one) return
        count(d, "besiegt")
        count(d, "besiegt_" + one.fam)
        if (isElite(e.elite)) count(d, "elite")
        if (isBoss(e.enemy)) count(d, "bosse")
        if (e.cls === "nah") count(d, "nahkampf")
        d.chronicle.found.enemies[e.enemy] = (d.chronicle.found.enemies[e.enemy] || 0) + 1
    },
    kampfende(d, e) {
        const won = e.result === "sieg"
        count(d, "kaempfe")
        count(d, "runden", e.rounds || 0)
        if (e.result === "flucht") count(d, "geflohen")
        if (!won) return
        count(d, "siege")
        if (e.boss && !e.used) count(d, "boss_ohne")
        if (e.boss && e.rounds > 0 && e.rounds <= FEAT_RASCH) count(d, "boss_rasch")
        if (e.hits === 0 && e.foes >= FEAT_GROUP) count(d, "unberuehrt")
        if (e.hp > 0 && e.hp <= FEAT_KNAPP) count(d, "knapp")
    },
    // Whoever turns back right behind the door was not on the road
    heimkehr(d, e) {
        const stats = d.chronicle.stats
        if (e.outcome === "niederlage") { count(d, "gescheitert"); stats.reihe = 0; return }
        if (!((e.steps || 0) >= DAY_STEPS)) return
        count(d, "heimgekehrt")
        count(d, "etappen", e.steps)
        count(d, "reihe")
        if (e.outcome === "sieg") count(d, "ans_ziel")
        stats.beste_reihe = Math.max(stats.beste_reihe || 0, stats.reihe)
    },
    beute(d) { count(d, "funde") },
    raetsel(d, e) { if (e.ok) count(d, "raetsel") },
    ereignis(d) { count(d, "ereignisse") },
    notiz(d, e) { if (NOTES.some(one => one.id === e.id) && d.chronicle.notes.indexOf(e.id) < 0) d.chronicle.notes.push(e.id) },
    zerlegt(d, e) { count(d, "zerlegt", e.n || 1) },
    hergestellt(d, e) { if (e.item) count(d, "gebaut", e.n || 1) },
    verbunden(d) { count(d, "verbunden") },
    gehoben(d, e) { count(d, "gehoben", e.n || 1) },
    veredelt(d) { count(d, "veredelt") },
    kauf(d, e) { count(d, "ausgegeben", e.money || 0) },
    verkauf(d, e) { count(d, "eingenommen", e.money || 0) },
    rueckkauf(d, e) { const stats = d.chronicle.stats; stats.eingenommen = Math.max(0, (stats.eingenommen || 0) - (e.money || 0)) },       // otherwise you could sell in circles
    lohn(d, e) { count(d, "lohn", e.money || 0) },
    auftrag(d, e) { if (e.state === "weg") count(d, "abgelehnt") }
}
export function countEvent(d, event) {
    const run = own(COUNT, event.kind)
    if (run) run(d, event)
}

// ---- Collection: what was ever in storage, in the backpack or worn. weapons, gear: best rarity + 1 · mods: best quality · uniques, uses: 1 · enemies: count

function everything(state) {
    const worn = []
    for (const slot of EQUIP) if (state.hero.equip[slot]) worn.push(state.hero.equip[slot])
    return worn.concat(state.stash.items, state.trip && state.trip.items || [])
}
const better = (table, id, value) => { if (!(table[id] >= value)) { table[id] = value; return true } return false }
// Returns true if something is new
export function collect(d) {
    const found = d.chronicle.found
    let fresh = false
    const see = (table, id, value) => { if (better(table, id, value)) fresh = true }
    for (const item of everything(d)) {
        if (item.k === "m") { see(found.mods, item.base, item.q); continue }
        see(item.k === "w" ? found.weapons : found.gear, item.base, item.rar + 1)
        if (item.uq) see(found.uniques, item.uq, 1)
        if (item.k === "w") for (const slot of Object.keys(item.mods)) if (item.mods[slot]) see(found.mods, item.mods[slot].base, item.mods[slot].q)
    }
    const goods = [d.goods, d.trip ? d.trip.goods : null]
    for (const bag of goods) if (bag && bag.uses) for (const id of Object.keys(bag.uses)) if (bag.uses[id] > 0) see(found.uses, id, 1)
    for (const one of d.hero.belt) if (one && one.n > 0) see(found.uses, one.id, 1)
    return fresh
}
const LISTS = { weapons: WEAPONS, mods: MODS, gear: GEAR, uniques: UNIQUES, enemies: FOES, uses: USES }
const sizeOf = table => Object.keys(table).length
const best = table => { let at = 0; for (const id of Object.keys(table)) at = Math.max(at, table[id]); return at }

// ---- Achievements

const bossRegions = REGIONS.filter(one => one.boss)
const entryOf = (state, id) => state.world.regions[id] || null
// Regions whose boss was defeated at danger level stage or higher. stage in world.regions is the highest open level: II open means that I is done
const beaten = (state, stage) => bossRegions.filter(one => { const at = entryOf(state, one.id); return !!at && (at.boss || 0) >= stage }).length
const chaptersDone = state => clamp(state.quests.main.chapter - 1, 0, CHAPTERS.length)
const questsDone = state => { let n = 0; for (const id of Object.keys(QUEST_KINDS)) n += state.quests.done[id] || 0; return n }
const GEAR_SET = {}
for (const one of GEAR) if (one.set) GEAR_SET[one.id] = one.set
const setMost = state => { const n = {}; let most = 0; for (const slot of EQUIP) { const item = state.hero.equip[slot], base = item && item.k === "g" ? GEAR_SET[item.base] : null; if (base) { n[base] = (n[base] || 0) + 1; most = Math.max(most, n[base]) } } return most }
const modsOn = item => { let n = 0; if (item.k === "w") for (const slot of Object.keys(item.mods)) if (item.mods[slot] && item.mods[slot].q >= 3) n++; return n }
// Per condition: [now, required]
const NEED = {
    stat: (s, need) => [numberOf(s, need.stat), need.at], level: (s, need) => [s.hero.level, need.level], attr: (s, need) => { let most = 0; for (const id of Object.keys(s.hero.attrs)) most = Math.max(most, s.hero.attrs[id]); return [most, need.attr] },
    keystone: s => [Object.keys(s.hero.talents).some(id => { const one = talent(id); return s.hero.talents[id] > 0 && !!one && one.key }) ? 1 : 0, 1], mastery: (s, need) => [masteryEarned(s.hero), need.mastery],
    regions: (s, need) => [bossRegions.filter(one => { const at = entryOf(s, one.id); return !!at && at.runs > 0 }).length, need.regions], bosses: (s, need) => [beaten(s, need.stage), need.bosses],
    found: (s, need) => [sizeOf(s.chronicle.found[need.found]), need.at || LISTS[need.found].length], rarity: (s, need) => [Math.max(best(s.chronicle.found.weapons), best(s.chronicle.found.gear)) > need.rarity ? 1 : 0, 1], quality: (s, need) => [best(s.chronicle.found.mods), need.quality],
    set: (s, need) => [setMost(s), need.set], full: (s, need) => { let most = 0; for (const item of everything(s)) most = Math.max(most, modsOn(item)); return [most, need.full] }, worn: (s, need) => [EQUIP.filter(slot => s.hero.equip[slot] && s.hero.equip[slot].rar >= need.worn).length, EQUIP.length],
    rooms: (s, need) => [ROOMS.filter(one => stageOf(s.base, one.id) >= need.stage).length, need.rooms], room: (s, need) => [stageOf(s.base, need.room), need.stage], projects: (s, need) => [s.base.research.done.length, need.projects || PROJECTS.length], plans: (s, need) => [s.base.known.length, need.plans],
    money: (s, need) => [s.goods.money, need.money], rank: (s, need) => [FACTIONS.filter(one => repRank(s, one.id) >= need.rank).length, need.factions], rivals: (s, need) => [FACTIONS.some(one => repRank(s, one.id) >= need.rivals && repRank(s, one.rival) >= need.rivals) ? 1 : 0, 1],
    series: (s, need) => [FACTIONS.filter(one => seriesAt(s, one.id) >= SERIES[one.id].steps.length).length, need.series], quests: (s, need) => [questsDone(s), need.quests], done: (s, need) => [s.quests.done[need.done] || 0, need.at],
    kinds: (s, need) => [Object.keys(QUEST_KINDS).filter(id => (s.quests.done[id] || 0) >= need.kinds).length, Object.keys(QUEST_KINDS).length], chapter: (s, need) => [chaptersDone(s), need.chapter], ending: s => [s.quests.ending ? 1 : 0, 1],
    notes: (s, need) => [s.chronicle.notes.length, need.notes || NOTES.length], zone: (s, need) => [s.world.zone || 0, need.zone]
}
const ORDER = Object.keys(NEED)
const RULE = {}                                              // Id of the achievement → rule
for (const one of FEATS) RULE[one.id] = NEED[ORDER.filter(id => one.need[id] !== undefined)[0]]
// { now, of } of an achievement, now at most of
export function featState(state, one) {
    const at = RULE[one.id](state, one.need)
    return { now: clamp(Math.floor(at[0]), 0, at[1]), of: at[1] }
}
export const dueFeats = state => FEATS.filter(one => { if (state.chronicle.feats[one.id] !== undefined) return false; const at = featState(state, one); return at.now >= at.of }).map(one => one.id)
const giftLines = weight => [{ id: "marken", text: thousands(FEAT_PAY[weight]) + " Marken" }].concat(FEAT_GIFT[weight] ? Object.keys(FEAT_GIFT[weight]).map(id => ({ id: "rohstoff_" + id, text: FEAT_GIFT[weight][id] + " " + matWord(id, FEAT_GIFT[weight][id]) })) : [])
export function award(d, out) {
    const list = dueFeats(d)
    for (const id of list) {
        const one = feat(id), gift = FEAT_GIFT[one.weight]
        d.chronicle.feats[id] = d.day
        d.goods.money += FEAT_PAY[one.weight]
        if (gift) for (const key of Object.keys(gift)) d.goods.mats[key] = (d.goods.mats[key] || 0) + gift[key]
        if (out) out.push({ kind: "erfolg", id, name: one.name, say: one.say, reward: giftLines(one.weight), text: "Erfolg: " + quoted(one.name) })
    }
    return list
}

// ---- News

const NEWS = ["rang", "kapitel", "ende", "erfolg", "stufe", "ausbau", "forschung", "lohn"]
export function addNews(d, kind, text) {
    d.news.push({ day: d.day, kind, text })
    if (d.news.length > NEWS_MAX) d.news = d.news.slice(-NEWS_MAX)
}

// ---- All together

export function settle(before, state, items) {
    const d = Object.assign({}, state), out = items.slice(), opened = {}
    const open = part => { if (!opened[part]) { opened[part] = true; d[part] = copy(state[part]) } }
    for (let i = 0; i < out.length; i++) {
        if (hears(out[i].kind)) { open("quests"); onEvent(d, out[i], out) }          // whatever newly arises in the process still gets its turn
        if (own(COUNT, out[i].kind)) { open("chronicle"); countEvent(d, out[i]) }
    }
    const moved = part => before[part] !== state[part], step = storyNow(d)
    // Goals that follow from the state (level, reputation, upgrades, bosses) report here
    if (step && step === storyNow(before) && storyReady(d) && !storyReady(before) && !out.some(one => one.kind === "geschichte")) out.push({ kind: "geschichte", step: step.id, state: "fertig", text: quoted(step.title) + ": Ziel erreicht. Weiter geht es im Journal." })
    if (moved("stash") || moved("hero") || moved("goods") || moved("trip")) { open("chronicle"); collect(d) }
    if (opened.chronicle || opened.quests || ["hero", "stash", "goods", "base", "world", "quests"].some(moved)) {
        if (dueFeats(d).length) { open("chronicle"); open("goods"); award(d, out) }
    }
    const told = out.filter(one => NEWS.indexOf(one.kind) >= 0 && one.text)
    if (told.length) { open("news"); for (const one of told) addNews(d, one.kind, one.text) }
    for (const part of Object.keys(opened)) if (JSON.stringify(d[part]) === JSON.stringify(state[part])) d[part] = state[part]
    return { state: d, items: out }
}

// ---- Views

export function featView(state) {
    const groups = FEAT_GROUPS.map(group => {
        const list = FEATS.filter(one => one.group === group.id).map(one => {
            const day = state.chronicle.feats[one.id], at = featState(state, one), done = day !== undefined
            return { id: one.id, name: one.name, text: one.text, say: done ? one.say : "", weight: one.weight, done, day: done ? day : 0, dayText: done ? "Tag " + thousands(day) : "", now: done ? at.of : at.now, of: at.of, share: done ? 1 : at.of ? at.now / at.of : 0, count: at.of > 1 && !done ? thousands(at.now) + " von " + thousands(at.of) : "", reward: giftLines(one.weight) }
        })
        return { id: group.id, name: group.name, done: list.filter(one => one.done).length, of: list.length, list }
    })
    const near = []
    for (const group of groups) for (const one of group.list) if (!one.done && one.share > 0) near.push({ id: one.id, name: one.name, text: one.text, count: one.count, share: one.share, group: group.name, at: near.length })
    near.sort((a, b) => b.share - a.share || a.at - b.at)                   // sort is not stable in Qt: always break ties yourself
    return { done: groups.reduce((n, one) => n + one.done, 0), of: FEATS.length, groups, near: near.slice(0, 3) }
}

const per = (a, b) => b > 0 ? String(Math.round(a / b * 10) / 10).replace(".", ",") : "–"
export function statsView(state) {
    const groups = COUNTER_GROUPS.map(group => ({ id: group.id, name: group.name, lines: COUNTERS.filter(one => one.group === group.id).map(one => ({ id: one.id, name: one.name, n: numberOf(state, one.id), text: thousands(numberOf(state, one.id)) + (one.unit || "") })) }))
    const fights = numberOf(state, "kaempfe"), known = Object.keys(state.chronicle.found.enemies).sort((a, b) => state.chronicle.found.enemies[b] - state.chronicle.found.enemies[a] || (a < b ? -1 : 1))
    groups[1].lines.push({ id: "runden", name: "Runden je Kampf", n: numberOf(state, "runden"), text: per(numberOf(state, "runden"), fights) })
    groups.push({ id: "auftraege", name: "Aufträge", lines: [{ id: "alle", name: "Erledigt", n: questsDone(state), text: thousands(questsDone(state)) }].concat(Object.keys(QUEST_KINDS).map(id => ({ id, name: questKind(id).name, n: state.quests.done[id] || 0, text: thousands(state.quests.done[id] || 0) }))) })
    return { day: state.day, seconds: state.seconds, groups, foes: known.slice(0, 5).map(id => ({ id, name: foe(id) ? foe(id).name : id, n: state.chronicle.found.enemies[id], text: thousands(state.chronicle.found.enemies[id]) + "-mal" })) }
}

// Collection: known and still unknown entries per section. Unknown ones only reveal where to look
const KINDS_OF = [
    { id: "weapons", name: "Waffen", art: "waffen/k/", note: (one, n) => one.text + " " + weaponClass(one.cls).name + ", bestes Stück: " + RARITIES[clamp(n - 1, 0, 5)].name + ".", hint: one => weaponClass(one.cls).name + ", ab Stufe " + one.from },
    { id: "mods", name: "Module", art: "dinge/", note: (one, n) => one.text + " Beste Güte: " + n + " von 5.", hint: one => "Ab Stufe " + one.from },
    { id: "gear", name: "Kleidung und Zubehör", art: "dinge/", note: (one, n) => one.text + " Bestes Stück: " + RARITIES[clamp(n - 1, 0, 5)].name + ".", hint: one => "Ab Stufe " + one.from },
    { id: "uniques", name: "Einzigartiges", art: "", note: one => one.story || "", hint: one => one.source },
    { id: "enemies", name: "Gegner", art: "gegner/k/", note: (one, n) => one.text + " " + thousands(n) + "-mal besiegt.", hint: one => one.boss ? "Ein Endgegner" : "Noch nie besiegt" },
    { id: "uses", name: "Verbrauchsmaterial", art: "dinge/", note: one => one.text || "", hint: () => "Noch nie besessen" }
]
// Notes to read. note: source and point in time or, as long as it is missing, the region
export function notesView(state) {
    const list = NOTES.map(one => {
        const known = state.chronicle.notes.indexOf(one.id) >= 0, area = REGIONS.filter(each => each.id === one.region)[0], where = area ? area.name : "Irgendwo"
        return { id: one.id, known, name: known ? one.title : "Fehlt noch", art: "", note: known ? [one.who, one.when].filter(text => text).join(", ") : where, n: known ? 1 : 0, text: known ? one.text : "", where }
    })
    return { id: "notes", name: "Notizen", now: list.filter(one => one.known).length, of: list.length, list }
}
export function collectionView(state) {
    const parts = KINDS_OF.map(kind => {
        const table = state.chronicle.found[kind.id], list = LISTS[kind.id].map(one => {
            const n = table[one.id] || 0, art = kind.id === "uniques" ? (one.kind === "w" ? "waffen/k/" : "dinge/") + one.base : kind.art + one.id
            return { id: one.id, known: n > 0, name: n ? one.name : "Unbekannt", art: art + ".png", note: n ? kind.note(one, n) : kind.hint(one), n }
        })
        return { id: kind.id, name: kind.name, now: list.filter(one => one.known).length, of: list.length, list }
    })
    parts.push(notesView(state))
    const now = parts.reduce((n, one) => n + one.now, 0), of = parts.reduce((n, one) => n + one.of, 0)
    return { now, of, share: of ? now / of : 0, parts }
}
export const rankNames = () => REP_RANKS.map(one => one.name)

// ---- Check on loading: "" or reason

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
export function checkChronicle(state) {
    const c = state.chronicle
    if (!isMap(c) || !isMap(c.stats) || !isMap(c.found) || !isMap(c.feats) || !Array.isArray(c.notes) || !Array.isArray(state.news)) return "Chronik fehlt"
    for (const id of Object.keys(c.stats)) if (!isWhole(c.stats[id], 0, 1e12)) return "Zähler unlesbar"
    for (const id of Object.keys(LISTS)) if (!isMap(c.found[id]) || Object.keys(c.found[id]).some(key => !isWhole(c.found[id][key], 0, 1e9))) return "Sammlung unlesbar"
    if (!c.notes.every(id => typeof id === "string")) return "Notizen unlesbar"
    for (const id of Object.keys(c.feats)) if (!isWhole(c.feats[id], 0, 1e6)) return "Erfolge unlesbar"
    return state.news.length <= NEWS_MAX && state.news.every(one => isMap(one) && typeof one.text === "string" && typeof one.kind === "string" && isWhole(one.day, 0, 1e6)) ? "" : "Neuigkeiten unlesbar"
}
