// Three puzzles, always solvable, from a seed: lamp field (schalter), sign lock (schloss), pipes (rohre).
//
//   makePuzzle(d, { kind, level, tries }) → puzzle. level 0 to 2, tries: additional attempts at the lock (talent "Dietrich")
//   movePuzzle(p, move) → { ok: true, puzzle } | { ok: false, error }. The old puzzle stays unchanged.
//     move: schalter { at } · rohre { at } · schloss { guess: [4 numbers from 0] }. Tiles count row by row from 0.
//   puzzleView(p) → everything for display        solvePuzzle(p) → list of moves that solve it
//
// Saved: { kind, level, moves, par, done: null|"geloest"|"gescheitert", … } and per type
//   schalter: size, cells (1 = lamp is lit) · schloss: signs, tries, code, rows: [{ guess, right, near }] · rohre: size, cells (masks), stuck, from, to (rows of inlet and outlet)
import { chance, clamp, isWhole, pick, plural, shuffle, whole } from "./kern.mjs"
import { PUZZLE } from "./balance/tour.mjs"

export const PUZZLES = {
    schalter: { name: "Lampenfeld", goal: "Alle Lampen müssen brennen. Wer eine antippt, schaltet auch ihre Nachbarn um." },
    schloss: { name: "Zeichenschloss", goal: "Vier Zeichen in der richtigen Reihenfolge. Ein Zeichen kann mehrmals vorkommen." },
    rohre: { name: "Leitungen", goal: "Verbinde den Einlauf links mit dem Auslauf rechts. Antippen dreht ein Rohr um ein Viertel." }
}
// Signs on the wheels of the lock. mark: substitute in case the interface has no picture
export const SIGNS = [
    { id: "welle", name: "Welle", mark: "≈" }, { id: "turm", name: "Turm", mark: "▲" }, { id: "auge", name: "Auge", mark: "●" }, { id: "tor", name: "Tor", mark: "■" },
    { id: "keim", name: "Keim", mark: "◆" }, { id: "kreuz", name: "Kreuz", mark: "+" }, { id: "stern", name: "Stern", mark: "∗" }
]

const done = p => p.done !== null
function cloned(p) {
    const next = Object.assign({}, p)
    if (p.cells) next.cells = p.cells.slice()
    if (p.rows) next.rows = p.rows.slice()
    return next
}

// ---- Lamp field

function flip(cells, size, at) {
    const x = at % size, y = Math.floor(at / size)
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < size && ny < size) cells[ny * size + nx] ^= 1
    }
}
const lit = cells => cells.every(one => one === 1)
// Shortest solution: every setting of the first row determines all further ones, the best of them wins
function lampTaps(start, size) {
    let best = null
    for (let first = 0; first < 1 << size; first++) {
        const cells = start.slice(), taps = []
        for (let at = 0; at < size * size; at++) {
            const tap = at < size ? (first >> at & 1) === 1 : cells[at - size] === 0
            if (tap) { flip(cells, size, at); taps.push(at) }
        }
        if (lit(cells) && (!best || taps.length < best.length)) best = taps
    }
    return best
}
function makeLamps(d, level) {
    const how = PUZZLE.schalter[level], size = how.size
    for (;;) {
        const cells = [], order = shuffle(d, Array.from({ length: size * size }, (_, i) => i))
        for (let i = 0; i < size * size; i++) cells.push(1)
        for (let i = 0; i < how.taps; i++) flip(cells, size, order[i])
        const best = lampTaps(cells, size)
        if (best && best.length >= Math.min(3, how.taps)) return { kind: "schalter", level, size, cells, moves: 0, par: best.length, done: null }
    }
}

// ---- Sign lock

function compare(code, guess) {
    let right = 0, near = 0
    const left = []
    for (let i = 0; i < code.length; i++) if (code[i] === guess[i]) right++; else left.push(code[i])
    for (let i = 0; i < code.length; i++) if (code[i] !== guess[i]) { const at = left.indexOf(guess[i]); if (at >= 0) { near++; left.splice(at, 1) } }
    return { right, near }
}
function makeLock(d, level, more) {
    const signs = PUZZLE.schloss[level].signs, code = []
    for (let i = 0; i < PUZZLE.length; i++) code.push(whole(d, 0, signs - 1))
    return { kind: "schloss", level, signs, tries: PUZZLE.tries + (more || 0), code, rows: [], moves: 0, par: 0, done: null }
}
function allCodes(signs) {
    let list = [[]]
    for (let i = 0; i < PUZZLE.length; i++) { const next = []; for (const one of list) for (let s = 0; s < signs; s++) next.push(one.concat([s])); list = next }
    return list
}
const fitting = (codes, rows) => codes.filter(code => rows.every(row => { const c = compare(code, row.guess); return c.right === row.right && c.near === row.near }))
// Next good attempt without knowing the code: the one that splits the remaining possibilities most evenly
export function nextGuess(p) {
    if (!p.rows.length) return [0, 0, 1, 1]
    const left = fitting(allCodes(p.signs), p.rows), pool = left.length > 60 ? left.filter((_, i) => i % Math.ceil(left.length / 60) === 0) : left
    let best = left[0], least = 1e9
    for (const guess of pool) {
        const count = {}
        let worst = 0
        for (const code of left) { const c = compare(code, guess), key = c.right * 5 + c.near; count[key] = (count[key] || 0) + 1; if (count[key] > worst) worst = count[key] }
        if (worst < least) { least = worst; best = guess }
    }
    return best
}

// ---- Pipes. Masks: 1 top, 2 right, 4 bottom, 8 left

const SIDES = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]]
const turn = mask => (mask << 1 | mask >> 3) & 15
const PIECES = [5, 3, 5, 3, 3, 7]
// Path from left to right without crossing, preferably not the direct one
function carve(d, size, from, to, least) {
    const seen = {}, path = [], end = to * size + size - 1
    let steps = 0
    const walk = at => {
        if (++steps > 4000) return false
        seen[at] = true
        path.push(at)
        if (at === end && path.length >= least) return true
        if (at !== end) for (const side of shuffle(d, SIDES)) {
            const x = at % size + side[1], y = Math.floor(at / size) + side[2]
            if (x >= 0 && y >= 0 && x < size && y < size && !seen[y * size + x] && walk(y * size + x)) return true
        }
        path.pop()
        delete seen[at]
        return false
    }
    return walk(from * size) ? path : null
}
const sideTo = (a, b, size) => b === a + 1 ? 2 : b === a - 1 ? 8 : b === a + size ? 4 : 1
// Which tiles carry water from the inlet, and does it arrive at the outlet?
function flood(p) {
    const wet = {}, queue = [], size = p.size, first = p.from * size
    if (p.cells[first] & 8) { wet[first] = true; queue.push(first) }
    while (queue.length) {
        const at = queue.pop()
        for (const side of SIDES) {
            const x = at % size + side[1], y = Math.floor(at / size) + side[2], next = y * size + x
            if (!(p.cells[at] & side[0]) || x < 0 || y < 0 || x >= size || y >= size || wet[next] || !(p.cells[next] & side[3])) continue
            wet[next] = true
            queue.push(next)
        }
    }
    const last = p.to * size + size - 1
    return { wet, through: !!wet[last] && (p.cells[last] & 2) > 0 }
}
function makePipes(d, level) {
    const how = PUZZLE.rohre[level], size = how.size
    for (;;) {
        const from = whole(d, 0, size - 1), to = whole(d, 0, size - 1), path = carve(d, size, from, to, size + 2)
        if (!path) continue
        const right = [], cells = [], stuck = []
        for (let i = 0; i < size * size; i++) { right.push(0); cells.push(pick(d, PIECES)); stuck.push(0) }
        for (let i = 0; i < path.length; i++) right[path[i]] = (i ? sideTo(path[i], path[i - 1], size) : 8) | (i < path.length - 1 ? sideTo(path[i], path[i + 1], size) : 2)
        // Some pipes of the path have a third connection that leads nowhere
        const wanted = right.slice()
        for (const at of path) { if (chance(d, 18)) wanted[at] |= pick(d, [1, 2, 4, 8]); cells[at] = wanted[at] }
        const rusty = shuffle(d, path).slice(0, how.stuck)
        for (const at of rusty) stuck[at] = 1
        for (let i = 0; i < cells.length; i++) if (!stuck[i]) for (let n = whole(d, 0, 3); n > 0; n--) cells[i] = turn(cells[i])
        let par = 0
        for (const at of path) par += need(cells[at], right[at])
        const p = { kind: "rohre", level, size, cells, stuck, from, to, moves: 0, par, done: null }
        if (par < how.least || par > how.most || flood(p).through) continue
        const shorter = pipeMoves(p, par)
        if (shorter) p.par = shorter.length
        if (p.par >= how.least) return p
    }
}
// Quarter turns until the pipe opens all required sides
function need(mask, sides) { let m = mask; for (let n = 0; n < 4; n++) { if ((m & sides) === sides) return n; m = turn(m) } return -1 }
// Shortest solution over all tiles, each only once. limit: only search for what manages with fewer turns (otherwise null)
function pipeMoves(p, limit) {
    const size = p.size, last = p.to * size + size - 1
    let best = null
    const walk = (at, came, seen, cost, taps) => {
        if (cost >= (best ? best.cost : limit)) return
        for (const side of SIDES) {
            if (side[0] === came) continue
            const n = need(p.cells[at], came | side[0])
            if (n < 0 || (n > 0 && p.stuck[at])) continue
            const x = at % size + side[1], y = Math.floor(at / size) + side[2], more = taps.concat(Array.from({ length: n }, () => at))
            if (at === last && side[0] === 2) { if (cost + n < (best ? best.cost : limit)) best = { cost: cost + n, taps: more } }
            else if (x >= 0 && y >= 0 && x < size && y < size && seen.indexOf(y * size + x) < 0) walk(y * size + x, side[3], seen.concat([y * size + x]), cost + n, more)
        }
    }
    walk(p.from * size, 8, [p.from * size], 0, [])
    return best ? best.taps : null
}

// ---- Shared

export function makePuzzle(d, wish) {
    const level = clamp(Math.floor(wish.level || 0), 0, 2)
    return wish.kind === "schloss" ? makeLock(d, level, wish.tries) : wish.kind === "rohre" ? makePipes(d, level) : makeLamps(d, level)
}
export function movePuzzle(p, move) {
    if (done(p)) return { ok: false, error: p.done === "geloest" ? "Das ist schon gelöst." : "Das Schloss lässt sich nicht mehr drehen." }
    if (!move || typeof move !== "object") return { ok: false, error: "So lässt sich hier nichts bewegen." }
    const next = cloned(p)
    if (p.kind === "schloss") {
        const guess = move.guess
        if (!Array.isArray(guess) || guess.length !== PUZZLE.length || !guess.every(one => isWhole(one, 0, p.signs - 1))) return { ok: false, error: "Stelle zuerst alle vier Räder ein." }
        const got = compare(p.code, guess)
        next.rows.push({ guess: guess.slice(), right: got.right, near: got.near })
        next.moves++
        next.done = got.right === PUZZLE.length ? "geloest" : next.rows.length >= p.tries ? "gescheitert" : null
        return { ok: true, puzzle: next }
    }
    if (!isWhole(move.at, 0, p.size * p.size - 1)) return { ok: false, error: "Dieses Feld gibt es nicht." }
    if (p.kind === "rohre") {
        if (p.stuck[move.at]) return { ok: false, error: "Dieses Rohr ist festgerostet." }
        next.cells[move.at] = turn(next.cells[move.at])
        next.moves++
        if (flood(next).through) next.done = "geloest"
        return { ok: true, puzzle: next }
    }
    flip(next.cells, p.size, move.at)
    next.moves++
    if (lit(next.cells)) next.done = "geloest"
    return { ok: true, puzzle: next }
}
// Solved cleanly: hardly a move too many, at the lock at least two attempts left
export const isClean = p => p.done === "geloest" && (p.kind === "schloss" ? p.tries - p.rows.length >= 2 : p.moves <= p.par + PUZZLE.spare)
export function solvePuzzle(p) {
    if (done(p)) return []
    if (p.kind === "schloss") return [{ guess: p.code.slice() }]
    const taps = p.kind === "rohre" ? pipeMoves(p, 99) : lampTaps(p.cells, p.size)
    return (taps || []).map(at => ({ at }))
}

// Everything for display:
//   { kind, name, goal, size, moves, par, done, clean, status, bonus, cells, rows, signs, tries, left, code }
//   cells: schalter [{ at, on }] · rohre [{ at, mask, up, right, down, left, stuck, wet }]     from, to: rows of inlet and outlet
//   rows (schloss): [{ guess: [{ id, name, mark }], right, near, text }]     code only once it is over
export function puzzleView(p) {
    const what = PUZZLES[p.kind], lock = p.kind === "schloss", water = p.kind === "rohre" ? flood(p).wet : {}
    const cells = lock ? [] : p.cells.map((one, at) => p.kind === "schalter" ? { at, on: one === 1 } : { at, mask: one, up: (one & 1) > 0, right: (one & 2) > 0, down: (one & 4) > 0, left: (one & 8) > 0, stuck: p.stuck[at] === 1, wet: !!water[at] })
    const left = lock ? p.tries - p.rows.length : null
    const status = p.done === "geloest" ? "Gelöst." : p.done ? "Gescheitert." : lock ? "Noch " + plural(left, "Versuch", "Versuche") + "." : plural(p.moves, "Zug", "Züge") + " gemacht, es geht in " + p.par + "."
    return {
        kind: p.kind, name: what.name, goal: what.goal, size: p.size || PUZZLE.length, moves: p.moves, par: p.par, done: p.done, clean: isClean(p), status,
        bonus: lock ? "Mit zwei Versuchen Reserve gelöst: mehr Erfahrung." : "In höchstens " + (p.par + PUZZLE.spare) + " Zügen gelöst: mehr Erfahrung.",
        cells, from: p.from === undefined ? null : p.from, to: p.to === undefined ? null : p.to, signs: lock ? SIGNS.slice(0, p.signs) : [], tries: lock ? p.tries : null, left,
        rows: lock ? p.rows.map(row => ({ guess: row.guess.map(s => SIGNS[s]), right: row.right, near: row.near, text: row.right + " am richtigen Platz, " + row.near + " am falschen" })) : [],
        code: lock && p.done ? p.code.map(s => SIGNS[s]) : null
    }
}
// "" or what is wrong with a saved puzzle. Never throws.
export function checkPuzzle(p) {
    if (!p || typeof p !== "object" || !Object.prototype.hasOwnProperty.call(PUZZLES, p.kind) || !isWhole(p.moves, 0, 1e6) || !isWhole(p.par, 0, 1e6) || [null, "geloest", "gescheitert"].indexOf(p.done) < 0) return "Rätsel unbrauchbar"
    if (p.kind === "schloss") return isWhole(p.signs, 2, SIGNS.length) && isWhole(p.tries, 1, 20) && Array.isArray(p.code) && p.code.length === PUZZLE.length && p.code.every(one => isWhole(one, 0, p.signs - 1)) && Array.isArray(p.rows) && p.rows.length <= p.tries && (p.done !== null || p.rows.length < p.tries)
        && p.rows.every(row => row && Array.isArray(row.guess) && row.guess.length === PUZZLE.length && row.guess.every(one => isWhole(one, 0, p.signs - 1))) ? "" : "Schloss unbrauchbar"
    if (!isWhole(p.size, 3, 5) || !Array.isArray(p.cells) || p.cells.length !== p.size * p.size || !p.cells.every(one => isWhole(one, 0, p.kind === "schalter" ? 1 : 15))) return "Rätselfeld unbrauchbar"
    return p.kind === "schalter" || (Array.isArray(p.stuck) && p.stuck.length === p.cells.length && isWhole(p.from, 0, p.size - 1) && isWhole(p.to, 0, p.size - 1)) ? "" : "Leitungen unbrauchbar"
}
