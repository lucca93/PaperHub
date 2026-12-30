// Pictures for the game rules. The marked squares come from the game's move generator, nothing is set by hand.

import { createPosition, squareOf, from, to, taken, kind, CASTLE } from "../rules/position.mjs"

// section: columns x rows squares from corner (bottom left), top row first
function cut(p, corner, columns, rows, marks) {
    const start = squareOf(corner), cells = []
    for (let row = rows - 1; row >= 0; row--) {
        for (let column = 0; column < columns; column++) {
            const square = start + row * 16 + column
            cells.push({ square: square, piece: p.board[square], mark: marks[square] || "", dark: ((square >> 4) + (square & 7)) % 2 === 0 })
        }
    }
    return cells
}

function load(fen) {
    const p = createPosition()
    p.load(fen)
    return p
}

// Where may the piece on square go? "zug" = move there, "schlag" = capture there
function marksFrom(p, square) {
    const all = [], count = p.generate(all, 0, false), marks = {}
    for (let i = 0; i < count; i++) if (from(all[i]) === square) marks[to(all[i])] = taken(all[i]) ? "schlag" : "zug"
    return marks
}

function board(fen, at, corner) {
    const p = load(fen)
    return cut(p, corner, 5, 5, marksFrom(p, squareOf(at)))
}

// One section of 5 x 5 squares per piece type, piece 1 pawn to 6 king
export function figure(piece) {
    if (piece === 1) return board("8/8/8/8/8/1p1p4/2P5/8 w - - 0 1", "c2", "a1")
    return board("8/8/8/8/8/2" + "PNBRQK"[piece - 1] + "5/8/8 w - - 0 1", "c3", "a1")
}

// Black has just moved the pawn two squares to d5
export function enPassant() { return board("8/8/8/3pP3/8/8/8/8 w - d6 0 1", "e5", "c3") }

// Castling short before and after, squares e1 to h1
export function castling() {
    const p = load("8/8/8/8/8/8/8/4K2R w K - 0 1")
    const before = cut(p, "e1", 4, 1, {})
    const all = [], count = p.generate(all, 0, false)
    for (let i = 0; i < count; i++) if (kind(all[i]) === CASTLE) { p.make(all[i]); break }
    return { before: before, after: cut(p, "e1", 4, 1, {}) }
}
