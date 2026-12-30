// Test bench for expeditions: actions that must succeed or fail, places right in front of the player character, clean texts. For tests/rules/oedland-tour*.test.mjs.
//   must(state, action) → { state, items }, checks every message · refuse(state, action, like) → rejection · clean(value, path) finds broken things in views · views(state) checks all views of the expedition
//   life(level, wish), begin(state, id, more), placed(state, kind, seed, id), win(state), change(state, edit) build situations · honest(state): everything offered works, nothing is missing
import assert from "node:assert/strict"
import * as T from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { apply } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { region } from "../../modules/ch.paperhub.oedland/rules/data/gebiete.mjs"
import { endBattle, makeLife, offered } from "./tourspieler.mjs"

export const STYLES = ["gewehr", "nahkampf", "technik", "heimlichkeit"]
export const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
export const change = (state, edit) => { const d = copy(state); edit(d); return freeze(d) }
// Nothing broken on the screen: no empty values in the text, no exclamation marks except in direct speech, no ß
export function clean(value, path) {
    if (typeof value === "number") assert.ok(Number.isFinite(value), path + " is not a number")
    else if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|\bnull\b|\{\w+%?\}|!(?!»)|ß|\s\s|\.\.|,\./.test(value), path + ": " + value)
    else if (value === undefined) assert.fail(path + " is missing")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) if (key !== "action" && key !== "item") clean(value[key], path + "." + key)
}
export const views = state => { clean(T.tripView(state), "tripView"); if (state.trip.spot) clean(T.spotView(state), "spotView"); if (state.trip.phase === "ende") clean(T.endView(state), "endView") }
export function must(state, action) {
    freeze(state)
    const done = apply(state, action)
    assert.ok(done.ok, JSON.stringify(action).slice(0, 200) + ": " + done.error)
    for (const one of done.items) assert.ok(typeof one.kind === "string" && typeof one.text === "string", JSON.stringify(one))
    clean(done.items.map(one => one.text), "Meldung")
    return done
}
export function refuse(state, action, like) {
    freeze(state)
    const done = apply(state, action)
    assert.equal(done.ok, false, "Should have been rejected: " + JSON.stringify(action).slice(0, 200))
    assert.match(done.error, /^[A-ZÄÖÜ0-9].*\.$/)
    clean(done.error, "rejection")
    if (like) assert.match(done.error, like)
    return done.error
}
export const begin = (state, id, more) => must(state, Object.assign({ type: "tour.start", region: id, stage: 1 }, more)).state
export const life = (level, more) => makeLife(41, Object.assign({ level }, more))
// Places a location right in front of the character
export function placed(state, kind, seed, id) {
    let now = begin(state, id || "gleis7")
    const names = region(id || "gleis7").places[kind === "elite" ? "kampf" : kind] || []
    now = change(now, d => { d.rng = seed || 7; for (const row of d.trip.layers.slice(0, -1)) for (const one of row) { one.kind = kind; one.hide = 0; if (names.length) one.place = names[(Math.imul(seed || 7, 2654435761) >>> 16) % names.length] } })
    return must(now, { type: "tour.weg", to: 0 })
}
export const win = state => must(endBattle(state, "sieg"), { type: "tour.weiter" })

// At every point: everything offered works, everything rejected is locked with a reason, and nothing else that the rules would accept is missing anywhere
export function honest(state) {
    const list = offered(state), known = {}
    for (const one of list) known[JSON.stringify(one.action)] = one.can
    for (const one of list) {
        const done = apply(state, one.action)
        assert.equal(done.ok, one.can, state.trip.phase + " " + JSON.stringify(one.action) + " offered: " + one.can + ", answer: " + (done.error || "yes"))
        if (!one.can) assert.ok(one.reason, "Blocked without a reason: " + JSON.stringify(one.action))
    }
    const all = [{ type: "tour.weiter" }, { type: "tour.umkehren" }, { type: "tour.kampf" }, { type: "tour.heim" }, { type: "tour.start", region: "rosthain", stage: 1 }, { type: "tour.zug", action: { type: "ende" } }]
    for (let i = 0; i < 9; i++) all.push({ type: "tour.wahl", option: i })
    for (let i = 0; i < 5; i++) all.push({ type: "tour.weg", to: i }, { type: "tour.mittel", at: i })
    for (const action of all) if (!known[JSON.stringify(action)]) refuse(state, action)
}
