// Position, move generator and position values. Independent of the display, runs in QML and in Node.
//
// Board in 0x88 format: square = rank * 16 + file, a1 = 0, h8 = 119. A square lies outside exactly when
// (square & 0x88) is not zero. This also holds for small negative numbers.
// Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king, plus 8 for Black.
// Move as a number: from | to << 7 | captured << 14 | promotion << 18 | kind << 21.

export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6
export const DOUBLE = 1, PASSANT = 2, CASTLE = 3     // kind of move
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const from = move => move & 127
export const to = move => move >> 7 & 127
export const taken = move => move >> 14 & 15
export const promoted = move => move >> 18 & 7
export const kind = move => move >> 21

const LETTERS = '.PNBRQK..pnbrqk'
const FILES = 'abcdefgh'
export const nameOf = square => FILES[square & 7] + ((square >> 4) + 1)
export const squareOf = name => FILES.indexOf(name[0]) + (Number(name[1]) - 1) * 16
// notation e2e4 or e7e8q
export const codeOf = move => nameOf(from(move)) + nameOf(to(move)) + (promoted(move) ? '..nbrq'[promoted(move)] : '')

export function filled(length, value) {
    const list = []
    for (let i = 0; i < length; i++) list.push(value)
    return list
}

// --- Values: piece plus square, for middlegame and endgame each, in centipawns ---

const WORTH = [[0, 90, 325, 338, 490, 990, 0], [0, 115, 300, 320, 540, 980, 0]]
export const PHASE = [0, 0, 1, 1, 2, 4, 0]           // 24 = all pieces on the board

// from White's point of view, top row = eighth rank
const FIELDS = {
    1: [[0, 0, 0, 0, 0, 0, 0, 0,
        60, 65, 60, 60, 60, 55, 50, 50,
        12, 18, 28, 36, 36, 30, 18, 12,
        2, 8, 10, 26, 28, 10, 6, 0,
        -4, -2, 8, 22, 24, 4, -6, -8,
        -2, -2, 2, 4, 6, -8, 6, 0,
        -4, 2, 0, -22, -20, 12, 12, -4,
        0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0,
        120, 115, 105, 100, 100, 105, 115, 120,
        70, 68, 60, 52, 52, 60, 68, 70,
        34, 28, 20, 14, 14, 20, 28, 34,
        16, 12, 4, 0, 0, 4, 12, 16,
        6, 6, 0, 4, 4, 0, 6, 6,
        8, 6, 8, 8, 8, 8, 6, 8,
        0, 0, 0, 0, 0, 0, 0, 0]],
    2: [[-70, -45, -30, -25, -25, -30, -45, -70,
        -40, -20, 10, 8, 8, 10, -20, -40,
        -20, 10, 22, 30, 30, 26, 14, -18,
        -8, 8, 20, 30, 28, 24, 12, -6,
        -10, 4, 16, 18, 20, 16, 8, -8,
        -22, -4, 12, 12, 14, 16, 2, -20,
        -34, -24, -6, 0, 2, -4, -20, -30,
        -60, -26, -34, -24, -22, -28, -26, -50]],
    3: [[-20, -10, -14, -12, -12, -14, -10, -20,
        -14, 6, -4, -6, -4, 8, 6, -18,
        -8, 12, 18, 16, 16, 20, 14, -4,
        -4, 6, 14, 28, 26, 14, 6, -4,
        -4, 10, 12, 22, 24, 10, 8, 0,
        0, 12, 14, 12, 12, 16, 12, 4,
        2, 16, 12, 2, 4, 12, 22, 2,
        -20, -4, -12, -16, -14, -12, -10, -18]],
    4: [[12, 14, 10, 16, 16, 8, 12, 14,
        18, 20, 28, 30, 30, 28, 20, 20,
        -2, 8, 12, 14, 14, 16, 12, -2,
        -10, -4, 4, 10, 10, 8, -4, -10,
        -18, -12, -6, 0, 2, -4, -4, -14,
        -22, -14, -8, -6, -4, -4, -6, -18,
        -24, -12, -10, -4, -2, 0, -8, -30,
        -10, -6, 2, 10, 10, 6, -14, -12]],
    5: [[-14, 0, 10, 12, 16, 16, 12, 14,
        -14, -28, 0, 4, 2, 20, 10, 22,
        -8, -8, 6, 8, 16, 26, 24, 24,
        -14, -12, -6, -4, 4, 8, 4, 4,
        -6, -12, -6, -4, -2, 0, 4, 0,
        -10, 2, -4, -2, -2, 2, 8, 4,
        -18, -4, 8, 4, 6, 10, -2, 0,
        -4, -12, -6, 8, -8, -16, -18, -30],
    [-8, 6, 10, 14, 14, 10, 6, 4,
        -8, 8, 16, 22, 26, 16, 14, 0,
        -10, 2, 10, 24, 24, 20, 10, 4,
        0, 12, 14, 24, 28, 22, 22, 14,
        -8, 12, 12, 24, 18, 18, 18, 10,
        -8, -12, 8, 4, 6, 10, 6, 2,
        -12, -12, -16, -10, -10, -14, -20, -20,
        -20, -18, -14, -20, -6, -18, -14, -26]],
    6: [[-50, -40, -40, -50, -50, -40, -40, -50,
        -40, -40, -40, -50, -50, -40, -40, -40,
        -40, -40, -45, -55, -55, -45, -40, -40,
        -40, -45, -50, -60, -60, -50, -45, -40,
        -30, -35, -40, -50, -50, -40, -35, -30,
        -14, -16, -22, -34, -34, -22, -16, -14,
        6, 6, -8, -26, -26, -10, 8, 8,
        4, 26, 14, -24, 0, -14, 30, 16],
    [-50, -30, -18, -14, -12, 0, -6, -30,
        -16, 10, 12, 14, 14, 24, 16, 2,
        2, 14, 20, 18, 20, 32, 30, 8,
        -8, 16, 22, 28, 28, 30, 22, 2,
        -16, -2, 18, 26, 26, 20, 6, -10,
        -18, -2, 10, 20, 20, 14, 4, -10,
        -26, -10, 4, 12, 12, 4, -6, -18,
        -48, -32, -20, -10, -24, -14, -24, -42]]
}

// tables for all pieces, Black mirrored and negated
const TABLE = [filled(16 * 128, 0), filled(16 * 128, 0)]
for (let piece = PAWN; piece <= KING; piece++) {
    for (let square = 0; square < 128; square++) {
        if (square & 0x88) continue
        for (const stage of [0, 1]) {
            const fields = FIELDS[piece][stage] || FIELDS[piece][0]
            const file = square & 7, rank = square >> 4
            TABLE[stage][piece * 128 + square] = WORTH[stage][piece] + fields[(7 - rank) * 8 + file]
            TABLE[stage][(piece + 8) * 128 + square] = -(WORTH[stage][piece] + fields[rank * 8 + file])
        }
    }
}

// --- Keys for positions: two independent 32-bit numbers ---

const CASTLING = 1920, EP = 1936, TURN = 1944
const keys = [[], []]
let seed = 20261227
function random32() {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return (t ^ t >>> 14) | 0
}
for (let i = 0; i < 1945; i++) {
    keys[0].push(random32())
    keys[1].push(random32())
}
const LOW = keys[0], HIGH = keys[1]

// --- Move patterns ---

const STEPS = [[], [], [33, 31, 18, 14, -33, -31, -18, -14], [17, 15, -17, -15], [16, 1, -16, -1],
    [17, 15, -17, -15, 16, 1, -16, -1], [17, 15, -17, -15, 16, 1, -16, -1]]
// REACH[to - from + 119]: which pieces reach this distance on an empty board, WAY: step to get there
const REACH = filled(239, 0), WAY = filled(239, 0)
for (const piece of [KNIGHT, BISHOP, ROOK, QUEEN, KING]) {
    for (const step of STEPS[piece]) {
        const far = piece === KNIGHT || piece === KING ? 1 : 7
        for (let n = 1; n <= far; n++) {
            REACH[step * n + 119] |= 1 << piece | 256 << piece
            WAY[step * n + 119] = step
        }
    }
}
for (const step of [15, 17]) {
    REACH[step + 119] |= 1 << PAWN
    REACH[119 - step] |= 256 << PAWN
}
// castling rights that remain when a square is entered or left
const KEEP = filled(128, 15)
KEEP[4] = 12; KEEP[7] = 14; KEEP[0] = 13; KEEP[116] = 3; KEEP[119] = 11; KEEP[112] = 7

export function createPosition() {
    const board = filled(128, 0), slot = filled(128, 0)
    const lists = [filled(16, 0), filled(16, 0)], counts = [0, 0], kings = [0, 0]
    const undo = []         // nine values per half-move
    const p = {
        board: board, lists: lists, counts: counts, kings: kings,
        side: 0, castle: 0, ep: -1, clock: 0, low: 0, high: 0, middle: 0, end: 0, phase: 0, ply: 0, number: 1
    }

    function put(square, piece) {
        const color = piece >> 3, index = piece * 128 + square
        board[square] = piece
        slot[square] = counts[color]
        lists[color][counts[color]++] = square
        p.middle += TABLE[0][index]
        p.end += TABLE[1][index]
        p.phase += PHASE[piece & 7]
        p.low ^= LOW[index]
        p.high ^= HIGH[index]
        if ((piece & 7) === KING) kings[color] = square
    }
    function remove(square) {
        const piece = board[square], color = piece >> 3, index = piece * 128 + square
        const list = lists[color], last = list[--counts[color]]
        board[square] = 0
        list[slot[square]] = last
        slot[last] = slot[square]
        p.middle -= TABLE[0][index]
        p.end -= TABLE[1][index]
        p.phase -= PHASE[piece & 7]
        p.low ^= LOW[index]
        p.high ^= HIGH[index]
    }
    function shift(source, target) {
        const piece = board[source], color = piece >> 3, a = piece * 128 + source, b = piece * 128 + target
        board[source] = 0
        board[target] = piece
        slot[target] = slot[source]
        lists[color][slot[source]] = target
        p.middle += TABLE[0][b] - TABLE[0][a]
        p.end += TABLE[1][b] - TABLE[1][a]
        p.low ^= LOW[a] ^ LOW[b]
        p.high ^= HIGH[a] ^ HIGH[b]
        if ((piece & 7) === KING) kings[color] = target
    }

    function load(fen) {
        const parts = fen.split(' ')
        for (let i = 0; i < 128; i++) board[i] = 0
        counts[0] = counts[1] = 0
        p.low = p.high = p.middle = p.end = p.phase = p.ply = 0
        parts[0].split('/').forEach((row, i) => {
            let file = 0
            for (const letter of row) {
                if (letter >= '1' && letter <= '8') file += Number(letter)
                else put((7 - i) * 16 + file++, LETTERS.indexOf(letter))
            }
        })
        p.side = parts[1] === 'b' ? 1 : 0
        p.castle = 0
        for (const letter of parts[2]) p.castle |= [1, 2, 4, 8]['KQkq'.indexOf(letter)] || 0
        p.ep = parts[3] && parts[3] !== '-' ? squareOf(parts[3]) : -1
        p.clock = Number(parts[4] || 0)
        p.number = Number(parts[5] || 1)
        p.low ^= LOW[CASTLING + p.castle]
        p.high ^= HIGH[CASTLING + p.castle]
        if (p.ep >= 0) { p.low ^= LOW[EP + (p.ep & 7)]; p.high ^= HIGH[EP + (p.ep & 7)] }
        if (p.side) { p.low ^= LOW[TURN]; p.high ^= HIGH[TURN] }
    }

    // Is there an attack by colour by on square?
    function attacked(square, by) {
        const list = lists[by]
        for (let i = counts[by] - 1; i >= 0; i--) {
            const at = list[i], gap = square - at + 119, piece = board[at]
            if ((REACH[gap] & 1 << piece) === 0) continue
            const type = piece & 7
            if (type === PAWN || type === KNIGHT || type === KING) return true
            const step = WAY[gap]
            let walk = at + step
            while (walk !== square && board[walk] === 0) walk += step
            if (walk === square) return true
        }
        return false
    }
    function inCheck() { return attacked(kings[p.side], 1 - p.side) }

    // Writes all moves into out from position n on and returns the next free position. The moves
    // may leave the own king in check. With captures only captures and promotions.
    function generate(out, n, captures) {
        const us = p.side, list = lists[us], ahead = us ? -16 : 16, home = us ? 6 : 1, last = us ? 0 : 7
        for (let i = counts[us] - 1; i >= 0; i--) {
            const source = list[i], piece = board[source] & 7
            if (piece === PAWN) {
                const next = source + ahead, promoting = next >> 4 === last
                if (board[next] === 0) {
                    if (promoting) {
                        out[n++] = source | next << 7 | QUEEN << 18
                        if (!captures) for (let q = ROOK; q >= KNIGHT; q--) out[n++] = source | next << 7 | q << 18
                    } else if (!captures) {
                        out[n++] = source | next << 7
                        if (source >> 4 === home && board[next + ahead] === 0) out[n++] = source | next + ahead << 7 | DOUBLE << 21
                    }
                }
                for (let side = -1; side <= 1; side += 2) {
                    const target = next + side
                    if (target & 0x88) continue
                    const victim = board[target]
                    if (victim !== 0 && victim >> 3 !== us) {
                        if (promoting) for (let q = QUEEN; q >= (captures ? QUEEN : KNIGHT); q--) out[n++] = source | target << 7 | victim << 14 | q << 18
                        else out[n++] = source | target << 7 | victim << 14
                    } else if (target === p.ep) out[n++] = source | target << 7 | (us ? 1 : 9) << 14 | PASSANT << 21
                }
                continue
            }
            const steps = STEPS[piece], slides = piece !== KNIGHT && piece !== KING
            for (let k = steps.length - 1; k >= 0; k--) {
                const step = steps[k]
                let target = source + step
                while ((target & 0x88) === 0) {
                    const victim = board[target]
                    if (victim !== 0) {
                        if (victim >> 3 !== us) out[n++] = source | target << 7 | victim << 14
                        break
                    }
                    if (!captures) out[n++] = source | target << 7
                    if (!slides) break
                    target += step
                }
            }
        }
        const rights = us ? p.castle >> 2 : p.castle & 3
        if (!captures && rights) {
            const king = us ? 116 : 4, them = 1 - us
            if ((rights & 1) && board[king + 1] === 0 && board[king + 2] === 0 && !attacked(king, them) && !attacked(king + 1, them))
                out[n++] = king | king + 2 << 7 | CASTLE << 21
            if ((rights & 2) && board[king - 1] === 0 && board[king - 2] === 0 && board[king - 3] === 0 && !attacked(king, them) && !attacked(king - 1, them))
                out[n++] = king | king - 2 << 7 | CASTLE << 21
        }
        return n
    }

    function remember(move) {
        const at = p.ply++ * 9
        undo[at] = move; undo[at + 1] = p.castle; undo[at + 2] = p.ep; undo[at + 3] = p.clock
        undo[at + 4] = p.low; undo[at + 5] = p.high; undo[at + 6] = p.middle; undo[at + 7] = p.end; undo[at + 8] = p.phase
    }
    function recall() {
        const at = --p.ply * 9
        p.castle = undo[at + 1]; p.ep = undo[at + 2]; p.clock = undo[at + 3]
        p.low = undo[at + 4]; p.high = undo[at + 5]; p.middle = undo[at + 6]; p.end = undo[at + 7]; p.phase = undo[at + 8]
        return undo[at]
    }
    function turn() {
        if (p.ep >= 0) { p.low ^= LOW[EP + (p.ep & 7)]; p.high ^= HIGH[EP + (p.ep & 7)]; p.ep = -1 }
        p.low ^= LOW[TURN]
        p.high ^= HIGH[TURN]
        p.side = 1 - p.side
    }

    // Makes the move. Returns false if the own king is in check afterwards. In both
    // cases unmake() must follow.
    function make(move) {
        const source = move & 127, target = move >> 7 & 127, victim = move >> 14 & 15, art = move >> 21
        const us = p.side, piece = board[source]
        remember(move)
        p.clock = victim !== 0 || (piece & 7) === PAWN ? 0 : p.clock + 1
        if (victim !== 0) remove(art === PASSANT ? target + (us ? 16 : -16) : target)
        const promotion = move >> 18 & 7
        if (promotion) { remove(source); put(target, promotion + us * 8) }
        else shift(source, target)
        if (art === CASTLE) {
            if (target > source) shift(source + 3, source + 1)
            else shift(source - 4, source - 1)
        }
        const left = p.castle & KEEP[source] & KEEP[target]
        if (left !== p.castle) {
            p.low ^= LOW[CASTLING + p.castle] ^ LOW[CASTLING + left]
            p.high ^= HIGH[CASTLING + p.castle] ^ HIGH[CASTLING + left]
            p.castle = left
        }
        turn()
        if (art === DOUBLE) {
            // Only record it if a pawn really stands next to it. That way repetitions count correctly.
            const pawn = us ? 1 : 9, a = target - 1, b = target + 1
            if ((a & 0x88) === 0 && board[a] === pawn || (b & 0x88) === 0 && board[b] === pawn) {
                p.ep = source + target >> 1
                p.low ^= LOW[EP + (target & 7)]
                p.high ^= HIGH[EP + (target & 7)]
            }
        }
        return !attacked(kings[us], 1 - us)
    }
    function unmake() {
        const move = undo[(p.ply - 1) * 9]
        const source = move & 127, target = move >> 7 & 127, victim = move >> 14 & 15, art = move >> 21
        const us = 1 - p.side
        p.side = us
        if (art === CASTLE) {
            if (target > source) shift(source + 1, source + 3)
            else shift(source - 1, source - 4)
        }
        if (move >> 18 & 7) { remove(target); put(source, PAWN + us * 8) }
        else shift(target, source)
        if (victim !== 0) put(art === PASSANT ? target + (us ? 16 : -16) : target, victim)
        recall()
    }
    function pass() { remember(0); p.clock++; turn() }
    function unpass() { recall(); p.side = 1 - p.side }

    // How often has the current position already occurred?
    function repeats() {
        let count = 0
        const first = Math.max(0, p.ply - p.clock)
        for (let i = p.ply - 2; i >= first; i -= 2) if (undo[i * 9 + 4] === p.low && undo[i * 9 + 5] === p.high) count++
        return count
    }

    function legal() {
        const all = [], count = generate(all, 0, false), good = []
        for (let i = 0; i < count; i++) {
            if (make(all[i])) good.push(all[i])
            unmake()
        }
        return good
    }
    // Move from the notation e2e4, null if not allowed
    function find(code) {
        const all = [], count = generate(all, 0, false)
        for (let i = 0; i < count; i++) {
            if (codeOf(all[i]) !== code) continue
            const good = make(all[i])
            unmake()
            return good ? all[i] : null
        }
        return null
    }
    // Neither White nor Black can still give mate
    function bare() {
        const minor = []
        for (const color of [0, 1]) {
            for (let i = 0; i < counts[color]; i++) {
                const square = lists[color][i], piece = board[square] & 7
                if (piece === KING) continue
                if (piece !== KNIGHT && piece !== BISHOP) return false
                minor.push(piece === KNIGHT ? 2 : (square >> 4) + square & 1)
            }
        }
        return minor.length < 2 || minor.every(shade => shade !== 2 && shade === minor[0])
    }

    p.load = load; p.attacked = attacked; p.inCheck = inCheck; p.generate = generate; p.make = make; p.unmake = unmake
    p.pass = pass; p.unpass = unpass; p.repeats = repeats; p.legal = legal; p.find = find; p.bare = bare
    load(START)
    return p
}
