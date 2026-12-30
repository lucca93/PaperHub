// Shared core: seeded randomness, draft of a state, execution of actions.
// The state is pure JSON and is never modified. Every action names the sections it changes (parts).
// Only these are copied. Unchanged sections keep their object identity, which makes saving cheap.

// ---- Randomness. d is a draft or any object with the field rng (whole number from 0).

export function roll(d) {
    d.rng = (d.rng + 0x6D2B79F5) >>> 0
    let t = d.rng
    t = Math.imul(t ^ (t >>> 15), 1 | t)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const between = (d, lo, hi) => lo + roll(d) * (hi - lo)
export const whole = (d, lo, hi) => lo + Math.floor(roll(d) * (hi - lo + 1))       // whole number, both limits possible
export const chance = (d, percent) => roll(d) * 100 < percent
export const pick = (d, list) => list[Math.floor(roll(d) * list.length)]
// weightOf(entry) returns the weight. Without a positive weight the result is null.
export function weighted(d, list, weightOf) {
    let sum = 0
    for (const one of list) sum += Math.max(0, weightOf(one))
    if (sum <= 0) return null
    let at = roll(d) * sum
    for (const one of list) { at -= Math.max(0, weightOf(one)); if (at < 0) return one }
    return list[list.length - 1]
}
export function shuffle(d, list) {
    const out = list.slice()
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(roll(d) * (i + 1)), keep = out[i]; out[i] = out[j]; out[j] = keep }
    return out
}
// Independent seed from a number and text
export function seedFrom(seed, text) {
    let h = (seed ^ 0x9E3779B9) >>> 0
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0
    h ^= h >>> 13
    return Math.imul(h, 1540483477) >>> 0
}

// ---- Text

// Name of a piece in a sentence. If it already carries a quotation (Mahlwerk "Ernte"), no second one is put around it
export const quoted = name => name.indexOf("«") >= 0 ? name : "«" + name + "»"

// ---- State

export const PARTS = ["hero", "stash", "goods", "base", "world", "trade", "quests", "trip", "battle", "chronicle", "news"]
export const copy = value => value === null || typeof value !== "object" ? value : JSON.parse(JSON.stringify(value))
// Shallow copy in which only the named sections are copies of their own
export function draft(state, parts) {
    const d = Object.assign({}, state)
    for (const part of parts) d[part] = copy(state[part])
    return d
}
export const nextId = d => d.nextId++

// Action tables: { "area.name": { parts: ["hero", …], run(d, action, out) } }
// run modifies only d and its named sections. Return value: text = rejected for this reason, otherwise nothing.
// out collects what happened: { kind, text, … }
export function perform(table, state, action) {
    const entry = action && Object.prototype.hasOwnProperty.call(table, action.type) ? table[action.type] : null
    if (!entry) return { ok: false, error: "Unbekannte Aktion" }
    const d = draft(state, entry.parts), out = [], refused = entry.run(d, action, out)
    return typeof refused === "string" ? { ok: false, error: refused } : { ok: true, state: d, items: out }
}

// ---- Computing

export const clamp = (value, lo, hi) => value < lo ? lo : value > hi ? hi : value
export const sum = (list, of) => { let total = 0; for (const one of list) total += of ? of(one) : one; return total }
export const round1 = value => Math.round(value * 10) / 10
export const isWhole = (value, lo, hi) => typeof value === "number" && Math.floor(value) === value && value >= lo && value <= hi

// ---- Text

export const comma = value => String(Math.round(value * 10) / 10).replace(".", ",").replace("-", "−")
export const thousands = value => String(Math.round(value)).replace("-", "−").replace(/\B(?=(\d{3})+(?!\d))/g, "’")
export const plural = (n, one, many) => thousands(n) + " " + (n === 1 ? one : many)
