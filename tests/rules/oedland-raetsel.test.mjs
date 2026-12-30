// WASTELAND, puzzles: always solvable, difficulty, refusals, display, saving, integration into the expedition. Run: node --test tests/rules/oedland-raetsel.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import * as P from "../../modules/ch.paperhub.oedland/rules/raetsel.mjs"
import { PUZZLE } from "../../modules/ch.paperhub.oedland/rules/balance/tour.mjs"
import { copy } from "../../modules/ch.paperhub.oedland/rules/kern.mjs"
import { apply, check } from "../../modules/ch.paperhub.oedland/rules/spiel.mjs"
import { spotView, tripView } from "../../modules/ch.paperhub.oedland/rules/tour.mjs"
import { makeLife } from "../../tools/oedland/tourspieler.mjs"

const KINDS = ["schalter", "schloss", "rohre"]
const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }
const make = (kind, level, seed, tries) => freeze(P.makePuzzle({ rng: seed * 7919 + 3 }, { kind, level, tries }))
const go = (p, move) => { const done = P.movePuzzle(freeze(p), move); assert.ok(done.ok, done.error); return done.puzzle }
function clean(value, path) {
    if (typeof value === "string") assert.ok(!/undefined|NaN|\[object|\bnull\b|!|ß|\s\s/.test(value), path + ": " + value)
    else if (value === undefined || Number.isNaN(value)) assert.fail(path + " fehlt")
    else if (value && typeof value === "object") for (const key of Object.keys(value)) clean(value[key], path + "." + key)
}
const every = (count, run) => { for (const kind of KINDS) for (let level = 0; level < 3; level++) for (let seed = 1; seed <= count; seed++) run(kind, level, seed, make(kind, level, seed)) }

test("Jedes Rätsel ist lösbar, beginnt ungelöst und hängt nur am Startwert", () => {
    every(120, (kind, level, seed, p) => {
        assert.equal(p.done, null)
        assert.equal(p.level, level)
        assert.equal(P.checkPuzzle(p), "")
        assert.equal(JSON.stringify(p), JSON.stringify(make(kind, level, seed)))
        const moves = P.solvePuzzle(p)
        assert.ok(moves.length > 0)
        let now = p
        for (const move of moves) { assert.equal(now.done, null); now = go(now, move); assert.equal(P.checkPuzzle(now), "") }
        assert.equal(now.done, "geloest", kind + " " + level + " " + seed)
        assert.equal(P.isClean(now), true)
        assert.deepEqual(P.solvePuzzle(now), [])
        if (kind !== "schloss") assert.equal(moves.length, p.par)
    })
})

test("Die Schwierigkeit steigt mit der Stufe und bleibt im Rahmen", () => {
    for (const kind of KINDS) {
        const mean = [0, 1, 2].map(level => { let sum = 0; for (let seed = 1; seed <= 80; seed++) { const p = make(kind, level, seed); sum += kind === "schloss" ? p.signs : p.par + p.size * p.size } return sum / 80 })
        assert.ok(mean[0] < mean[1] && mean[1] < mean[2], kind + " " + mean)
    }
    every(80, (kind, level, seed, p) => {
        if (kind === "schalter") assert.ok(p.par >= 3 && p.par <= PUZZLE.schalter[level].taps, "Lampen: " + p.par)
        if (kind === "rohre") assert.ok(p.par >= PUZZLE.rohre[level].least && p.par <= PUZZLE.rohre[level].most && p.stuck.filter(one => one).length === PUZZLE.rohre[level].stuck, "Leitungen: " + p.par)
        if (kind === "schloss") assert.ok(p.code.length === 4 && p.code.every(one => one >= 0 && one < PUZZLE.schloss[level].signs))
    })
})

test("Kein kürzerer Weg als angegeben: Lampenfeld vollständig durchgerechnet", () => {
    for (let seed = 1; seed <= 25; seed++) {
        const p = make("schalter", 1, seed), field = p.cells.reduce((sum, one, at) => sum | one << at, 0), full = (1 << 9) - 1, masks = []
        for (let at = 0; at < 9; at++) { const next = go(p, { at }); masks.push(next.cells.reduce((sum, one, i) => sum | one << i, 0) ^ field) }
        let least = 99
        for (let set = 0; set < 512; set++) { let now = field, n = 0; for (let at = 0; at < 9; at++) if (set >> at & 1) { now ^= masks[at]; n++ } if (now === full && n < least) least = n }
        assert.equal(p.par, least)
    }
})

test("Schloss: Hinweise stimmen, Überlegen reicht fast immer, Versuche gehen zu Ende", () => {
    for (let level = 0; level < 3; level++) {
        let solved = 0
        for (let seed = 1; seed <= 40; seed++) {
            let p = make("schloss", level, seed)
            while (!p.done) {
                const guess = P.nextGuess(p)
                p = go(p, { guess })
                const row = p.rows[p.rows.length - 1], right = guess.filter((one, i) => one === p.code[i]).length
                let both = 0
                for (let sign = 0; sign < p.signs; sign++) both += Math.min(guess.filter(one => one === sign).length, p.code.filter(one => one === sign).length)
                assert.deepEqual([row.right, row.near], [right, both - right])
            }
            if (p.done === "geloest") solved++
        }
        assert.ok(solved >= 38, "Stufe " + level + ": " + solved + " von 40")
    }
    const p = make("schloss", 1, 5), wrong = p.code.map(one => (one + 1) % p.signs)
    let now = p
    for (let i = 0; i < PUZZLE.tries; i++) { assert.equal(now.done, null); now = go(now, { guess: wrong }) }
    assert.equal(now.done, "gescheitert")
    assert.equal(P.isClean(now), false)
    assert.equal(P.movePuzzle(now, { guess: p.code }).ok, false)
    assert.equal(make("schloss", 1, 5, 2).tries, PUZZLE.tries + 2)
    // Solved at the last moment is solved, but not cleanly
    now = p
    for (let i = 0; i < PUZZLE.tries - 1; i++) now = go(now, { guess: wrong })
    now = go(now, { guess: p.code })
    assert.equal(now.done, "geloest")
    assert.equal(P.isClean(now), false)
})

test("Leitungen: vier Drehungen sind keine, Verrostetes dreht nicht, das Wasser folgt den Rohren", () => {
    for (let seed = 1; seed <= 40; seed++) {
        const p = make("rohre", 2, seed), free = p.stuck.indexOf(0)
        let now = p
        for (let i = 0; i < 4 && !now.done; i++) now = go(now, { at: free })
        if (!now.done) assert.deepEqual(now.cells, p.cells)
        const rusty = P.movePuzzle(p, { at: p.stuck.indexOf(1) })
        assert.equal(rusty.ok, false)
        assert.match(rusty.error, /festgerostet/)
        let end = p
        for (const move of P.solvePuzzle(p)) end = go(end, move)
        const view = P.puzzleView(end)
        assert.ok(view.cells[end.to * end.size + end.size - 1].wet && view.cells[end.to * end.size + end.size - 1].right)
        assert.ok(view.cells[end.from * end.size].wet && view.cells[end.from * end.size].left)
        assert.equal(P.puzzleView(p).cells[p.to * p.size + p.size - 1].wet && (p.cells[p.to * p.size + p.size - 1] & 2) > 0, false)
    }
})

test("Umwege sind erlaubt, aber nur kurze gelten als sauber", () => {
    for (let seed = 1; seed <= 20; seed++) {
        const p = make("schalter", 2, seed), moves = P.solvePuzzle(p)
        let now = go(go(p, { at: 0 }), { at: 0 })
        assert.deepEqual(now.cells, p.cells)
        for (const move of moves) now = go(now, move)
        assert.equal(P.isClean(now), true)
        now = p
        for (let i = 0; i < 4; i++) now = go(now, { at: 5 })
        for (const move of moves) now = go(now, move)
        assert.equal(now.done, "geloest")
        assert.equal(P.isClean(now), false)
    }
})

test("Unsinnige Züge werden mit einem Satz abgelehnt und ändern nichts", () => {
    every(3, (kind, level, seed, p) => {
        const before = JSON.stringify(p)
        for (const move of [null, undefined, 5, "links", {}, { at: -1 }, { at: 99 }, { at: 1.5 }, { at: "0" }, { at: NaN }, { guess: [0, 1] }, { guess: [0, 0, 0, 99] }, { guess: "0123" }, { guess: [0, 0, 0, null] }]) {
            const done = P.movePuzzle(p, move)
            assert.equal(done.ok, false, kind + " " + JSON.stringify(move))
            assert.match(done.error, /^[A-ZÄÖÜ].*\.$/)
        }
        assert.equal(JSON.stringify(p), before)
    })
})

test("Anzeige: vollständig, in Sätzen, der Code bleibt bis zum Ende geheim", () => {
    every(12, (kind, level, seed, p) => {
        const view = P.puzzleView(p)
        clean(view, kind)
        assert.equal(view.kind, kind)
        assert.equal(view.code, null)
        assert.ok(view.name && view.goal.endsWith(".") && view.status.endsWith(".") && view.bonus.endsWith("."))
        if (kind === "schloss") {
            assert.equal(view.signs.length, p.signs)
            assert.equal(view.left, p.tries)
            assert.equal(JSON.stringify(view).includes("\"code\":["), false)
            const next = P.puzzleView(go(p, { guess: [0, 1, 2, 3] }))
            clean(next, kind)
            assert.equal(next.rows.length, 1)
            assert.equal(next.rows[0].guess.length, 4)
            assert.deepEqual(P.puzzleView(go(p, { guess: p.code })).code.map(one => one.id), p.code.map(one => P.SIGNS[one].id))
        } else {
            assert.equal(view.cells.length, p.size * p.size)
            assert.ok(view.cells.every((one, at) => one.at === at))
        }
    })
    assert.equal(new Set(P.SIGNS.map(one => one.mark)).size, P.SIGNS.length)
})

test("Speicherbar: reines JSON, Beschädigtes fällt auf, die Prüfung wirft nie", () => {
    every(5, (kind, level, seed, p) => {
        const loaded = JSON.parse(JSON.stringify(p))
        assert.deepEqual(loaded, copy(p))
        assert.equal(P.checkPuzzle(loaded), "")
        const bad = [d => { d.kind = "anders" }, d => { d.done = "ja" }, d => { d.moves = -1 }]
        if (kind === "schloss") bad.push(d => { d.code = [0, 1] }, d => { d.code[0] = 9 }, d => { d.rows = null }, d => { d.rows = [{ guess: [0] }] }, d => { d.signs = 40 }, d => { d.tries = 0 }, d => { for (let i = 0; i < d.tries; i++) d.rows.push({ guess: [0, 0, 0, 0], right: 0, near: 0 }) })
        else bad.push(d => { d.cells.pop() }, d => { d.cells[0] = 77 }, d => { d.size = 9 }, d => { d.cells = null })
        if (kind === "schalter") bad.push(d => { d.cells[2] = 6 })
        if (kind === "rohre") bad.push(d => { d.stuck = [] }, d => { d.from = 8 }, d => { d.to = -1 })
        for (const edit of bad) { const d = copy(p); edit(d); assert.notEqual(P.checkPuzzle(d), "", kind + " " + edit) }
    })
    for (const value of [null, undefined, 5, "x", [], {}, { kind: "toString" }, { kind: "rohre", moves: 0, done: null }]) assert.notEqual(P.checkPuzzle(value), "")
})

test("In der Expedition: jede Art lösen, aufgeben oder aufbrechen, die Schwierigkeit folgt dem Gebiet", () => {
    const ways = {}, levels = {}
    for (let i = 0; i < 48; i++) {
        const [id, lv, want] = [["rosthain", 5, 0], ["salz", 14, 1], ["glasfelder", 24, 2]][i % 3]
        let state = apply(makeLife(300 + i % 6, { level: lv, style: i % 2 ? "technik" : "nahkampf" }), { type: "tour.start", region: id, stage: 1 }).state
        state = copy(state)
        state.rng = 1000 + i * 77
        for (const row of state.trip.layers.slice(0, -1)) for (const one of row) { one.kind = "raetsel"; one.hide = 0 }
        state = freeze(apply(state, { type: "tour.weg", to: 0 }).state)
        const puzzle = state.trip.spot.puzzle, view = spotView(state)
        levels[puzzle.kind] = levels[puzzle.kind] || {}
        levels[puzzle.kind][want] = Math.max(levels[puzzle.kind][want] || 0, puzzle.level)
        assert.ok(view.puzzle.name && view.leave.can, "Weggehen muss immer gehen")
        assert.equal(check(state), "")
        // Giving up
        const left = apply(state, view.leave.action)
        assert.ok(left.ok)
        assert.equal(tripView(left.state).phase, "weg")
        // Forcing it open, if offered
        for (const one of view.options.filter(each => each.can)) { const done = apply(state, one.action); assert.ok(done.ok, done.error); assert.equal(check(done.state), ""); ways[puzzle.kind + "." + one.id] = true }
        // Solve, saveable after every move
        let now = state, last = null
        for (const move of P.solvePuzzle(puzzle)) { last = apply(JSON.parse(JSON.stringify(now)), { type: "tour.raetsel", move }); assert.ok(last.ok, last.error); now = freeze(last.state); assert.equal(check(now), "") }
        assert.ok(last.items.some(one => one.kind === "raetsel" && one.ok && one.clean))
        assert.equal(tripView(now).phase, "beute")
        assert.ok(now.trip.spot.loot.items.length >= 1)
        assert.ok(now.trip.xp > state.trip.xp)
        ways[puzzle.kind] = true
        // Lock bungled: over, but the path goes on
        if (puzzle.kind === "schloss") {
            let lost = state
            const wrong = puzzle.code.map(one => (one + 1) % puzzle.signs)
            for (let n = 0; n < puzzle.tries; n++) { const done = apply(lost, { type: "tour.raetsel", move: { guess: wrong } }); assert.ok(done.ok, done.error); lost = done.state }
            assert.equal(check(lost), "")
            assert.equal(apply(lost, { type: "tour.raetsel", move: { guess: wrong } }).ok, false)
            ways.verspielt = true
        }
    }
    for (const kind of KINDS) { assert.ok(ways[kind], "Nie gelöst: " + kind); assert.ok(levels[kind][2] >= levels[kind][0], kind) }
    assert.ok(ways.verspielt)
    assert.ok(Object.values(levels).some(one => one[0] === 0) && Object.values(levels).some(one => one[2] === 2), JSON.stringify(levels))
})
