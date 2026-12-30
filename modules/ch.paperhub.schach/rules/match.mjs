// A game of human against animal: moves, notation, end, taking back, saving.
// Squares count from 0 to 63 here: a1 = 0, h1 = 7, a8 = 56.

import { createPosition, codeOf, from, to, taken, promoted, kind, PAWN, KING, CASTLE, PASSANT, START } from "./position.mjs"
import { OPPONENTS, byId } from "./opponents.mjs"

export const SCHEMA = 1
export const REPEATS = 3        // the same position this often ends the game
export const QUIET_PLIES = 100  // half-moves without a pawn move or capture until a draw
const VALUE = [0, 1, 3, 3, 5, 9, 0]
const LETTER = ["", "", "S", "L", "T", "D", "K"]
const FILES = "abcdefgh"
const small = square => (square >> 4) * 8 + (square & 7)
const wide = field => (field >> 3) * 16 + (field & 7)

export const REASONS = {
    matt: "Schachmatt",
    patt: "Patt, kein Zug mehr möglich",
    wiederholung: "Dreimal dieselbe Stellung",
    fuenfzig: "Fünfzig Züge ohne Fortschritt",
    material: "Zu wenig Figuren für ein Matt",
    aufgabe: "Partie aufgegeben"
}

// wish: { opponent: ID, side: 0 White or 1 Black for the human }
export function createMatch(wish) {
    const pos = createPosition()
    let opponent = byId(wish.opponent).id
    let side = wish.side === 1 ? 1 : 0
    let codes = [], log = [], captured = [], helps = 0, reason = "", legal = pos.legal()

    // move in German notation, called before executing it
    function notation(move) {
        if (kind(move) === CASTLE) return to(move) > from(move) ? "0-0" : "0-0-0"
        const source = from(move), piece = pos.board[source] & 7, strikes = taken(move) !== 0
        const target = FILES[to(move) & 7] + ((to(move) >> 4) + 1)
        if (piece === PAWN) return (strikes ? FILES[source & 7] + "x" : "") + target + LETTER[promoted(move)]
        const twins = legal.filter(other => to(other) === to(move) && from(other) !== source && (pos.board[from(other)] & 7) === piece)
        let exact = ""
        if (twins.length) {
            if (twins.every(other => (from(other) & 7) !== (source & 7))) exact = FILES[source & 7]
            else if (twins.every(other => from(other) >> 4 !== source >> 4)) exact = String((source >> 4) + 1)
            else exact = FILES[source & 7] + ((source >> 4) + 1)
        }
        return LETTER[piece] + exact + (strikes ? "x" : "") + target
    }
    function judge() {
        if (legal.length === 0) return pos.inCheck() ? "matt" : "patt"
        if (pos.bare()) return "material"
        if (pos.repeats() >= REPEATS - 1) return "wiederholung"
        return pos.clock >= QUIET_PLIES ? "fuenfzig" : ""
    }
    function apply(move) {
        const text = notation(move)
        pos.make(move)
        legal = pos.legal()
        reason = judge()
        codes.push(codeOf(move))
        captured.push(taken(move))
        log.push(text + (reason === "matt" ? "#" : pos.inCheck() ? "+" : ""))
    }
    function playCode(code) {
        if (reason !== "") return false
        const move = legal.find(one => codeOf(one) === code)
        if (move === undefined) return false
        apply(move)
        return true
    }
    // Moves of a piece. promotion means: a piece must be chosen before moving.
    function targets(field) {
        const list = []
        if (reason !== "") return list
        for (const move of legal) {
            if (from(move) !== wide(field) || promoted(move) > 0 && promoted(move) < 5) continue
            list.push({ to: small(to(move)), capture: taken(move) !== 0, promotion: promoted(move) !== 0 })
        }
        return list
    }
    // promotion: 2 knight, 3 bishop, 4 rook, 5 queen
    function play(source, target, promotion) {
        const move = legal.find(one => from(one) === wide(source) && to(one) === wide(target) && (promoted(one) === 0 || promoted(one) === (promotion || 5)))
        return pos.side === side && move !== undefined && playCode(codeOf(move))
    }
    // back to the last own move
    function canUndo() { return reason === "" && codes.length > side && pos.side === side }
    function undo() {
        if (!canUndo()) return false
        for (let i = 0; i < 2; i++) {
            pos.unmake()
            codes.pop(); log.pop(); captured.pop()
        }
        legal = pos.legal()
        helps++
        return true
    }
    function resign() {
        if (reason !== "") return false
        reason = "aufgabe"
        return true
    }
    // 1 won, 0 drawn, -1 lost, from the human's point of view
    function result() {
        if (reason === "aufgabe") return -1
        if (reason === "matt") return pos.side === side ? -1 : 1
        return 0
    }

    function view() {
        const board = []
        for (let field = 0; field < 64; field++) board.push(pos.board[wide(field)])
        const prey = [[], []]       // what White and what Black have captured
        let balance = 0
        captured.forEach((piece, i) => { if (piece) prey[i & 1].push(piece) })
        for (const piece of board) balance += VALUE[piece & 7] * (piece >> 3 === side ? 1 : -1)
        for (const list of prey) list.sort((a, b) => (b & 7) - (a & 7))
        const last = codes.length ? codes[codes.length - 1] : ""
        const field = (code, at) => FILES.indexOf(code[at]) + (Number(code[at + 1]) - 1) * 8
        return {
            opponent: opponent, side: side, turn: pos.side, over: reason !== "", yours: reason === "" && pos.side === side,
            board: board, check: pos.inCheck() ? small(pos.kings[pos.side]) : -1,
            last: last ? [field(last, 0), field(last, 2)] : [-1, -1],
            struck: captured.length > 0 && captured[captured.length - 1] !== 0,
            prey: prey, balance: balance, log: log.slice(), count: codes.length, helps: helps,
            canUndo: canUndo(), reason: reason, result: result()
        }
    }
    function summary() {
        const name = byId(opponent).name, number = Math.floor(codes.length / 2) + 1
        if (reason !== "") return ["Verloren gegen ", "Unentschieden gegen ", "Gewonnen gegen "][result() + 1] + name
        // For the library card: first the progress, then who is to move
        return "Zug " + number + (pos.side === side ? ", du bist am Zug, gegen " + name : ", " + name + " am Zug")
    }
    function serialize() {
        return JSON.stringify({ opponent: opponent, side: side, moves: codes.join(" "), helps: helps, resigned: reason === "aufgabe" })
    }
    // Takes over a save only if everything is correct. Otherwise the game stays as it is.
    function restore(text) {
        let saved
        try { saved = JSON.parse(text) } catch (error) { return false }
        if (!saved || typeof saved.moves !== "string" || saved.side !== 0 && saved.side !== 1 || !OPPONENTS.some(one => one.id === saved.opponent)) return false
        const list = saved.moves === "" ? [] : saved.moves.split(" ")
        const old = { codes: codes, opponent: opponent, side: side, helps: helps, resigned: reason === "aufgabe" }
        const replay = moves => {
            pos.load(START)
            codes = []; log = []; captured = []; reason = ""
            legal = pos.legal()
            return moves.every(playCode)
        }
        if (!replay(list)) {
            replay(old.codes)
            if (old.resigned) reason = "aufgabe"
            return false
        }
        opponent = saved.opponent
        side = saved.side
        helps = Number.isInteger(saved.helps) && saved.helps > 0 ? saved.helps : 0
        if (saved.resigned === true && reason === "") reason = "aufgabe"
        return true
    }

    return {
        view: view, targets: targets, play: play, playCode: playCode, undo: undo, resign: resign,
        help: () => { helps++ }, moves: () => codes.slice(), summary: summary, serialize: serialize, restore: restore
    }
}
