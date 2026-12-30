// What stands above the individual lives: preferences, Memory Book, statistics over all lives and achievements. Stored in the game's settings, separate from the logbook,
// and therefore survives a new life as well as an unreadable logbook. Immutable, the same object means: nothing to write.
//
//   own  = { v, prefs, memorial: [{ key, name, face, origin, level, day, seconds, text }], lives: [row], before: totals | null, feats: { id: name of the life that had it first } }
//   row = { key, name, level, day, seconds, wins, foes, bosses, quests, trips, done, end: "" | "gefallen" | "beendet" }      oldest first
//   before = totals of the lives for which there is no more room in lives: { n, fallen, done, level, day, seconds, wins, foes, bosses, quests, trips }
//   newer: true if the file comes from a newer version. It can then be read, but is never written
import { isWhole, thousands } from "./kern.mjs"
import { QUEST_KINDS } from "./balance/auftrag.mjs"
import { FEATS, FEAT_GROUPS } from "./data/erfolge.mjs"

export const OWN_SCHEMA = 1
const MEMORIAL_MAX = 20
const LIVES_MAX = 40
const SUMS = ["seconds", "wins", "foes", "bosses", "quests", "trips"]

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
const whole = (value, max) => isWhole(value, 0, max) ? value : 0

// ---- Reading

function readStone(raw) {
    if (!isMap(raw) || typeof raw.name !== "string" || typeof raw.text !== "string") return null
    return { key: typeof raw.key === "string" ? raw.key.slice(0, 20) : "", name: raw.name.slice(0, 14), face: String(raw.face || "h_1"), origin: String(raw.origin || ""), level: isWhole(raw.level, 1, 999) ? raw.level : 1, day: isWhole(raw.day, 0, 1e6) ? raw.day : 1, seconds: whole(raw.seconds, 1e10), text: raw.text.slice(0, 200) }
}
function readRow(raw) {
    if (!isMap(raw) || typeof raw.key !== "string" || typeof raw.name !== "string") return null
    const row = { key: raw.key.slice(0, 20), name: raw.name.slice(0, 14), level: whole(raw.level, 999) || 1, day: whole(raw.day, 1e6) || 1, done: raw.done === true, end: raw.end === "gefallen" || raw.end === "beendet" ? raw.end : "" }
    for (const id of SUMS) row[id] = whole(raw[id], 1e12)
    return row
}
function readBefore(raw) {
    if (!isMap(raw) || !isWhole(raw.n, 1, 1e6)) return null
    const sum = { n: raw.n, fallen: whole(raw.fallen, 1e6), done: whole(raw.done, 1e6), level: whole(raw.level, 999) || 1, day: whole(raw.day, 1e6) || 1 }
    for (const id of SUMS) sum[id] = whole(raw[id], 1e12)
    return sum
}
const readList = (raw, read, max) => (Array.isArray(raw) ? raw.map(read).filter(one => one) : []).slice(0, max)
// settings: what storage.settings() returned. old: logbook of the first version, which still held preferences and Memory Book itself. Never throws
export function readOwn(settings, old) {
    let raw = {}
    try { raw = JSON.parse(JSON.stringify(settings || {})) } catch (e) { raw = {} }         // the platform does not supply pure JavaScript lists
    const known = isMap(raw) && typeof raw.v === "number", from = known ? raw : isMap(old) ? old : {}, feats = {}
    if (isMap(from.feats)) for (const id of Object.keys(from.feats)) if (typeof from.feats[id] === "string") feats[id] = from.feats[id].slice(0, 14)
    const own = { v: OWN_SCHEMA, prefs: isMap(from.prefs) ? from.prefs : {}, memorial: readList(from.memorial, readStone, MEMORIAL_MAX), lives: readList(from.lives, readRow, LIVES_MAX), before: readBefore(from.before), feats }
    return known && raw.v > OWN_SCHEMA ? Object.assign(own, { newer: true }) : own
}

// ---- Updating

function rowOf(state, end) {
    const stats = state.chronicle.stats, done = state.quests.done
    return {
        key: String(state.seed), name: state.hero.name, level: state.hero.level, day: state.day, done: !!state.quests.main.done, end, seconds: state.seconds, wins: stats.siege || 0, foes: stats.besiegt || 0, bosses: stats.bosse || 0,
        quests: Object.keys(QUEST_KINDS).reduce((n, id) => n + (done[id] || 0), 0), trips: stats.heimgekehrt || 0
    }
}
function fold(before, row) {
    const old = before || { n: 0, fallen: 0, done: 0, level: 1, day: 1 }, sum = { n: old.n + 1, fallen: old.fallen + (row.end === "gefallen" ? 1 : 0), done: old.done + (row.done ? 1 : 0), level: Math.max(old.level, row.level), day: Math.max(old.day, row.day) }
    for (const id of SUMS) sum[id] = (old[id] || 0) + row[id]
    return sum
}
// Records a life. Not after every move, only on a new day, a new level, a new achievement or an ending. A save slot of your own turns nothing back
export function noteLife(own, state, end) {
    const row = rowOf(state, end), at = own.lives.findIndex(one => one.key === row.key), old = at >= 0 ? own.lives[at] : null, fresh = Object.keys(state.chronicle.feats).filter(id => own.feats[id] === undefined)
    if (old && !fresh.length && row.level <= old.level && row.day <= old.day && (old.done || !row.done) && row.end === old.end && row.name === old.name) return own
    let lives = own.lives, before = own.before, feats = own.feats
    if (old) {
        for (const id of ["level", "day"].concat(SUMS)) row[id] = Math.max(row[id], old[id])
        row.done = row.done || old.done
        lives = lives.map((one, i) => i === at ? row : one)
    } else {
        lives = lives.concat([row])
        if (lives.length > LIVES_MAX) {
            let gone = lives.findIndex(one => one.end !== "")
            if (gone < 0) gone = 0
            before = fold(before, lives[gone])
            lives = lives.filter((one, i) => i !== gone)
        }
    }
    if (fresh.length) { feats = Object.assign({}, feats); for (const id of fresh) feats[id] = row.name }
    return Object.assign({}, own, { lives, before, feats })
}
// A discarded life no longer runs
export function endLife(own, key) {
    return own.lives.some(one => one.key === key && !one.end) ? Object.assign({}, own, { lives: own.lives.map(one => one.key === key && !one.end ? Object.assign({}, one, { end: "beendet" }) : one) }) : own
}
// key: the same life appears only once in the Memory Book, even if the logbook could not be written after the first entry
export function addStone(own, state, text) {
    const hero = state.hero, stone = { key: String(state.seed), name: hero.name, face: hero.face, origin: hero.origin, level: hero.level, day: state.day, seconds: state.seconds, text }
    return Object.assign({}, own, { memorial: [stone].concat(own.memorial.filter(one => one.key !== stone.key)).slice(0, MEMORIAL_MAX) })
}
export function withPref(own, name, value) {
    const prefs = Object.assign({}, own.prefs)
    prefs[name] = value
    return Object.assign({}, own, { prefs })
}

// ---- View

// 65 → «1 Min.», 7260 → «2 Std. 1 Min.»
export function timeText(seconds) {
    const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60)
    return hours ? thousands(hours) + " Std. " + minutes % 60 + " Min." : minutes + " Min."
}
const ENDS = { gefallen: "Gefallen", beendet: "Beendet" }
export function ownView(own) {
    const all = own.lives.reduce(fold, own.before) || { n: 0, fallen: 0, done: 0, level: 0, day: 0 }, line = (id, name, n) => ({ id, name, text: typeof n === "string" ? n : thousands(n || 0) })
    const groups = FEAT_GROUPS.map(group => {
        const list = FEATS.filter(one => one.group === group.id).map(one => ({ id: one.id, name: one.name, text: one.text, done: own.feats[one.id] !== undefined, by: own.feats[one.id] || "" }))
        return { id: group.id, name: group.name, done: list.filter(one => one.done).length, of: list.length, list }
    })
    return {
        lines: [
            line("leben", "Begonnene Leben", all.n), line("fertig", "Geschichte beendet", all.done), line("gefallen", "Für immer gefallen", all.fallen), line("zeit", "Gespielt", timeText(all.seconds || 0)), line("stufe", "Höchste Stufe", all.level), line("tag", "Längstes Leben", all.day === 1 ? "1 Tag" : thousands(all.day) + " Tage"),
            line("heim", "Heimgekehrt", all.trips), line("siege", "Gewonnene Kämpfe", all.wins), line("besiegt", "Gegner besiegt", all.foes), line("bosse", "Endgegner besiegt", all.bosses), line("auftraege", "Erledigte Aufträge", all.quests)
        ],
        lives: own.lives.slice().reverse().map(one => ({ key: one.key, name: one.name, level: one.level, day: one.day, time: timeText(one.seconds), wins: one.wins, bosses: one.bosses, state: one.end, text: ENDS[one.end] || (one.done ? "Geschichte beendet" : "Läuft") })),
        more: own.before ? own.before.n : 0,
        feats: { done: groups.reduce((n, one) => n + one.done, 0), of: FEATS.length, groups }
    }
}