// The library: four lives, three own saves each. All in one file, immutable like the game state.
// own (preferences, memory book, statistics across all lives) is only attached to it in memory and written separately: gesamt.mjs
//
//   shelf   = { v, active: 0–3 | −1, serial, profiles: [profile | null ×4], lost: [{ at, raw }], own }
//   profile = { state, savedAt, serial, manual: [{ state, savedAt, serial } | null ×3] }
//   lost    = what check rejects, unchanged: raw as read, at the slot back then. If a later version can read it, it returns by itself. Deleted only on request
//
// serial rises with every save. Orderings come from it, because the tablet's clock can jump. savedAt only serves the display.
import { isWhole, thousands } from "./kern.mjs"
import { addStone, endLife, noteLife, ownView, readOwn, timeText, withPref } from "./gesamt.mjs"
import { check, isHarsh, lifeText, mend, placeText, summaryOf as summaryOfLife } from "./spiel.mjs"

export const SCHEMA = 1
export const PROFILES = 4
export const MANUALS = 3
const LOST_MAX = 8              // about 1.6 MB, the file may grow to 4 MB

const empties = n => { const out = []; for (let i = 0; i < n; i++) out.push(null); return out }
export { timeText } from "./gesamt.mjs"
// settings: what storage.settings() returns, here and in parse
export const emptyShelf = settings => ({ v: SCHEMA, active: -1, serial: 0, profiles: empties(PROFILES), lost: [], own: readOwn(settings) })
// For storage.storeSettings. The same object as before: nothing to write. null: the file belongs to a newer version and stays as it is
export const ownOf = shelf => shelf.own.newer ? null : shelf.own

const isMap = value => !!value && typeof value === "object" && !Array.isArray(value)
const withProfile = (shelf, at, profile, more) => Object.assign({}, shelf, { profiles: shelf.profiles.map((one, i) => i === at ? profile : one) }, more)

// ---- Reading and writing

// Finished text per slot and unchanged section. After a turn usually only a small part is new, the rest comes from memory.
// Deliberately no WeakMap: it makes Qt 6.10.3 crash during garbage collection.
const kept = {}
// Character-identical to JSON.stringify(value). of: how a field is written
function written(value, of) {
    const out = []
    for (const key of Object.keys(value)) { const text = of(value[key], key); if (text !== undefined) out.push(JSON.stringify(key) + ":" + text) }
    return "{" + out.join(",") + "}"
}
function stateText(state, slot) {
    const old = kept[slot]
    if (old && old.state === state) return old.text
    const parts = {}, text = written(state, (value, key) => {
        const before = old ? old.parts[key] : null, same = before && before.value === value && value !== null && typeof value === "object"
        parts[key] = same ? before : { value, text: JSON.stringify(value) }
        return parts[key].text
    })
    kept[slot] = { state, parts, text }
    return text
}
const entryText = (entry, slot) => entry === null ? "null" : written(entry, (value, key) => key === "state" ? stateText(value, slot) : key === "manual" ? "[" + value.map((one, k) => entryText(one, slot + "." + k)).join(",") + "]" : JSON.stringify(value))
function lostText(lost) {
    if (!kept.lost || kept.lost.value !== lost) kept.lost = { value: lost, text: JSON.stringify(lost) }
    return kept.lost.text
}
// the service book without own
export const write = shelf => written(shelf, (value, key) => key === "own" ? undefined : key === "profiles" ? "[" + value.map((one, at) => entryText(one, String(at))).join(",") + "]" : key === "lost" ? lostText(value) : JSON.stringify(value))

const entryOf = (raw, state) => ({ state, savedAt: typeof raw.savedAt === "number" ? raw.savedAt : 0, serial: isWhole(raw.serial, 0, 1e12) ? raw.serial : 0 })
const readEntry = raw => isMap(raw) && !check(raw.state) ? entryOf(raw, raw.state) : null
// A life with its own saves: { profile | null, rest | null, broken, how }. rest: what check rejects, unchanged.
// rescue: instead of the broken state, whatever is intact of it applies (how "geflickt"), otherwise the latest own save (how "ersetzt")
function readProfile(raw, rescue) {
    const list = isMap(raw) && Array.isArray(raw.manual) ? raw.manual : [], bad = []
    const manual = empties(MANUALS).map((none, k) => { const one = readEntry(list[k]); if (list[k] && !one) bad.push(list[k]); return one })
    let entry = readEntry(raw), how = ""
    if (!entry) {
        bad.unshift(raw)
        const state = rescue && isMap(raw) ? mend(raw.state) : null
        if (state) { entry = entryOf(raw, state); how = "geflickt" }
        else if (rescue) for (const one of manual) if (one && (!entry || one.serial > entry.serial)) { entry = one; how = "ersetzt" }
    }
    const rest = bad.filter(one => isMap(one) && isMap(one.state))
    return { profile: entry ? { state: entry.state, savedAt: entry.savedAt, serial: entry.serial, manual } : null, rest: rest.length ? Object.assign({}, rest[0], { manual: rest.slice(1) }) : null, broken: bad.length > 0, how }
}
const nameOf = raw => raw && isMap(raw.state.hero) && typeof raw.state.hero.name === "string" && raw.state.hero.name ? raw.state.hero.name.slice(0, 14) : "Ein Leben"
const lossText = (name, one) => !one.rest ? "Ein Teil des Dienstbuchs war beschädigt und fehlt jetzt."
    : !one.profile ? name + " liess sich nicht lesen. Nichts ist gelöscht: Das Leben liegt unter «Spielstände»."
    : one.how === "geflickt" ? name + " war nur zum Teil lesbar. Das Heile gilt weiter, der ganze Stand liegt unter «Spielstände»."
    : one.how === "ersetzt" ? name + " liess sich nicht lesen. Der jüngste eigene Stand springt ein, der letzte liegt unter «Spielstände»."
    : "Ein eigener Stand von " + name + " liess sich nicht lesen. Er liegt unter «Spielstände»."
// { shelf, repaired, text } or null. Never throws. A broken life does not disturb the others and is not lost (lost).
// repaired: something broken was noticed while reading. text: a sentence about it or about a returned life, otherwise ""
export function parse(text, settings) {
    let raw = null
    try { raw = JSON.parse(text) } catch (e) { return null }
    if (!isMap(raw) || raw.v !== SCHEMA || !Array.isArray(raw.profiles)) return null
    let repaired = raw.profiles.length !== PROFILES
    const fresh = [], notes = [], profiles = empties(PROFILES).map((none, at) => {
        const from = raw.profiles[at]
        if (from === null || from === undefined) return null
        const one = readProfile(from, true)
        if (one.broken) { repaired = true; notes.push(lossText(nameOf(one.rest), one)) }
        if (one.rest) fresh.push({ at, raw: one.rest })
        return one.profile
    })
    // What was rejected earlier and is now readable returns to its slot, otherwise to a free one
    const older = Array.isArray(raw.lost) ? raw.lost.filter(one => isMap(one) && isMap(one.raw) && isMap(one.raw.state)).map(one => ({ at: isWhole(one.at, 0, PROFILES - 1) ? one.at : 0, raw: one.raw })) : [], still = []
    for (const one of older) {
        const back = readProfile(one.raw, false), at = !profiles[one.at] ? one.at : profiles.indexOf(null)
        if (!back.profile || at < 0) { still.push(one); continue }
        profiles[at] = back.profile
        if (back.rest) still.push({ at, raw: back.rest })
        notes.push(nameOf(one.raw) + " ist wieder lesbar und liegt auf Platz " + (at + 1) + ".")
    }
    let active = isWhole(raw.active, 0, PROFILES - 1) && profiles[raw.active] ? raw.active : -1, serial = isWhole(raw.serial, 0, 1e12) ? raw.serial : 0
    for (let i = 0; i < PROFILES; i++) if (profiles[i]) {
        serial = Math.max(serial, profiles[i].serial)
        for (const one of profiles[i].manual) if (one) serial = Math.max(serial, one.serial)
    }
    if (active < 0) for (let i = 0; i < PROFILES; i++) if (profiles[i] && (active < 0 || profiles[i].serial > profiles[active].serial)) active = i
    let own = readOwn(settings, raw)
    for (const one of profiles) if (one) own = noteLife(own, one.state, "")
    return { shelf: { v: SCHEMA, active, serial, profiles, lost: fresh.concat(still).slice(0, LOST_MAX), own }, repaired, text: notes[0] || (repaired ? "Ein Teil des Dienstbuchs war beschädigt und fehlt jetzt." : "") }
}

// ---- Lives

export const stateOf = shelf => shelf.active >= 0 && shelf.profiles[shelf.active] ? shelf.profiles[shelf.active].state : null
export const freePlace = shelf => { for (let i = 0; i < PROFILES; i++) if (!shelf.profiles[i]) return i; return -1 }

export function keepState(shelf, state, now) {
    const old = shelf.profiles[shelf.active]
    return old ? withProfile(shelf, shelf.active, { state, savedAt: now, serial: shelf.serial + 1, manual: old.manual }, { serial: shelf.serial + 1, own: noteLife(shelf.own, state, "") }) : shelf
}
// the statistics after the life in slot at is over
const closed = (shelf, at) => shelf.profiles[at] ? noteLife(shelf.own, shelf.profiles[at].state, "beendet") : shelf.own
// A new life in slot at. Whatever was there is gone
export const addProfile = (shelf, at, state, now) => withProfile(shelf, at, { state, savedAt: now, serial: shelf.serial + 1, manual: empties(MANUALS) }, { active: at, serial: shelf.serial + 1, own: noteLife(closed(shelf, at), state, "") })
export const switchTo = (shelf, at) => shelf.profiles[at] ? Object.assign({}, shelf, { active: at }) : shelf
export function dropProfile(shelf, at) {
    const next = withProfile(shelf, at, null, { own: closed(shelf, at) })
    if (shelf.active !== at) return next
    let latest = -1
    for (let i = 0; i < PROFILES; i++) if (next.profiles[i] && (latest < 0 || next.profiles[i].serial > next.profiles[latest].serial)) latest = i
    return Object.assign(next, { active: latest })
}
// Throw away an unreadable life for good, at counts in shelf.lost
export function dropLost(shelf, at) {
    const gone = shelf.lost[at], lost = shelf.lost.filter((one, i) => i !== at), seed = gone ? gone.raw.state.seed : null
    const lives = lost.some(one => one.raw.state.seed === seed) || shelf.profiles.some(one => one && one.state.seed === seed)
    return Object.assign({}, shelf, { lost }, lives ? null : { own: endLife(shelf.own, String(seed)) })
}
// "Unrelenting": the running life goes into the memory book and frees its slot
export function bury(shelf, state) {
    const next = dropProfile(shelf, shelf.active)
    return Object.assign(next, { own: addStone(noteLife(next.own, state, "gefallen"), state, lifeText(state)) })
}

// ---- Own saves. Return value: new library or the reason why it is not possible

export function manualReason(shelf) {
    const state = stateOf(shelf)
    return !state ? "Es läuft kein Leben." : isHarsh(state) ? "«Unerbittlich» kennt nur den einen Stand, der sich selbst schreibt." : state.battle ? "Mitten im Kampf lässt sich nichts beiseitelegen." : ""
}
export function saveManual(shelf, at, now) {
    const reason = manualReason(shelf), old = shelf.profiles[shelf.active]
    if (reason) return reason
    if (!isWhole(at, 0, MANUALS - 1)) return "Diesen Platz gibt es nicht."
    return withProfile(shelf, shelf.active, Object.assign({}, old, { manual: old.manual.map((one, i) => i === at ? { state: old.state, savedAt: now, serial: shelf.serial + 1 } : one) }), { serial: shelf.serial + 1 })
}
export function loadManual(shelf, at, now) {
    const old = shelf.profiles[shelf.active], one = old ? old.manual[at] : null
    if (!one) return "Auf diesem Platz liegt kein Stand."
    if (isHarsh(old.state)) return "«Unerbittlich» lässt sich nicht zurückdrehen."
    return withProfile(shelf, shelf.active, { state: one.state, savedAt: now, serial: shelf.serial + 1, manual: old.manual }, { serial: shelf.serial + 1 })
}

export const pref = (shelf, name) => shelf.own.prefs[name]
export const setPref = (shelf, name, value) => Object.assign({}, shelf, { own: withPref(shelf.own, name, value) })

// ---- Views

// "Statistics" page: across all lives
export const recordView = shelf => ownView(shelf.own)
const entryView = (entry, at) => entry ? { at, name: entry.state.hero.name, face: entry.state.hero.face, level: entry.state.hero.level, chapter: entry.state.quests.main.chapter, done: entry.state.quests.main.done, day: entry.state.day, time: timeText(entry.state.seconds), place: placeText(entry.state), difficulty: entry.state.difficulty, savedAt: entry.savedAt, serial: entry.serial } : null
// Unreadable entries only show what can be read safely. saves: how many saves depend on them
function lostView(one, at) {
    const state = one.raw.state, level = isMap(state.hero) && isWhole(state.hero.level, 1, 999) ? state.hero.level : 0, day = isWhole(state.day, 1, 1e6) ? state.day : 0
    return { at, name: nameOf(one.raw), level, day, savedAt: typeof one.raw.savedAt === "number" ? one.raw.savedAt : 0, saves: 1 + (Array.isArray(one.raw.manual) ? one.raw.manual.length : 0), sub: [level ? "Stufe " + level : "", day ? "Tag " + thousands(day) : ""].filter(part => part).join(" · "), text: "Diese Fassung von WASTELAND kann das Leben nicht lesen. Es bleibt liegen und kehrt zurück, sobald eine spätere es kann." }
}
export const shelfView = shelf => ({
    active: shelf.active, free: freePlace(shelf), memorial: shelf.own.memorial, manualReason: manualReason(shelf), lost: shelf.lost.map(lostView),
    profiles: shelf.profiles.map((one, i) => one ? Object.assign(entryView(one, i), { active: i === shelf.active, manual: one.manual.map(entryView) }) : null)
})
export function summaryOf(shelf) {
    const state = stateOf(shelf)
    return state ? summaryOfLife(state) : "Noch kein Leben im Dienstbuch"
}
