// The computer opponent. Computes in short slices, so that pause and return take effect immediately.
//
//   const thinker = createThinker()
//   thinker.begin({ moves: ["e2e4", ...], skill: { depth, time, noise, haste, book }, seed: 1 })
//   while (!(answer = thinker.step(400)).done) {}
//
// skill.depth  search depth in half-moves
// skill.time   thinking time in milliseconds
// skill.nodes  highest number of positions examined (for tests, otherwise omit)
// skill.noise  fuzziness of the judgement in centipawns, 0 = always plays the best move
// skill.haste  share of moves in which the reply is overlooked
// skill.book   knows openings

import { createPosition, codeOf, filled, PAWN, BISHOP, ROOK, QUEEN, KING } from "./position.mjs"
import { bookMove } from "./book.mjs"

const MATE = 30000, SURE = 29000, INFINITE = 32000
const PRICE = [0, 100, 320, 330, 500, 960, 0]
const SIZE = 1 << 16, MASK = SIZE - 1
const EXACT = 1, LOWER = 2, UPPER = 3
const PASSED = [0, 6, 10, 20, 38, 66, 105, 0]

export function createThinker() {
    const pos = createPosition()
    const board = pos.board, lists = pos.lists, counts = pos.counts, kings = pos.kings
    const make = pos.make, unmake = pos.unmake, generate = pos.generate, attacked = pos.attacked
    const tableKey = filled(SIZE, 0), tableMove = filled(SIZE, 0), tableScore = filled(SIZE, 0), tableInfo = filled(SIZE, 0)
    const moves = filled(8192, 0), order = filled(8192, 0)
    const killers = filled(256, 0), history = filled(16 * 128, 0)
    const pawns = [filled(10, 0), filled(10, 0)], front = [filled(10, 0), filled(10, 0)]
    let nodes = 0, deadline = 0, stopped = false, hasty = false
    let job = null

    function random() {
        job.seed = job.seed + 0x6D2B79F5 | 0
        let t = Math.imul(job.seed ^ job.seed >>> 15, 1 | job.seed)
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
        return ((t ^ t >>> 14) >>> 0) / 4294967296
    }

    // --- Judgement of a position, from the point of view of the side to move ---

    function evaluate(alpha, beta) {
        const phase = pos.phase > 24 ? 24 : pos.phase, sign = pos.side ? -1 : 1
        let score = (pos.middle * phase + pos.end * (24 - phase)) / 24
        if (score * sign > beta + 220 || score * sign < alpha - 220) return score * sign | 0

        for (let i = 0; i < 10; i++) {
            pawns[0][i] = pawns[1][i] = front[1][i] = 0
            front[0][i] = 7
        }
        // front: rearmost pawn per file from the opponent's point of view, bounds passed pawns
        for (let color = 0; color < 2; color++) {
            const list = lists[color]
            for (let i = counts[color] - 1; i >= 0; i--) {
                const square = list[i]
                if ((board[square] & 7) !== PAWN) continue
                const file = (square & 7) + 1, rank = square >> 4
                pawns[color][file]++
                if (color === 0 ? rank < front[0][file] : rank > front[1][file]) front[color][file] = rank
            }
        }
        for (let color = 0; color < 2; color++) {
            const list = lists[color], own = pawns[color], other = pawns[1 - color], block = front[1 - color]
            let sum = 0, bishops = 0
            for (let i = counts[color] - 1; i >= 0; i--) {
                const square = list[i], piece = board[square] & 7, file = (square & 7) + 1
                if (piece === PAWN) {
                    const rank = square >> 4
                    if (own[file] > 1) sum -= 9
                    if (own[file - 1] === 0 && own[file + 1] === 0) sum -= 11
                    if (color === 0) {
                        if (block[file] <= rank && block[file - 1] <= rank && block[file + 1] <= rank) sum += PASSED[rank]
                    } else if (block[file] >= rank && block[file - 1] >= rank && block[file + 1] >= rank) sum += PASSED[7 - rank]
                } else if (piece === ROOK) {
                    if (own[file] === 0) sum += other[file] === 0 ? 22 : 11
                } else if (piece === BISHOP) bishops++
            }
            if (bishops > 1) sum += 32
            if (phase > 10) {
                const file = (kings[color] & 7) + 1
                sum -= (own[file] === 0 ? 20 : 0) + (own[file - 1] === 0 && file > 1 ? 11 : 0) + (own[file + 1] === 0 && file < 8 ? 11 : 0)
            }
            score += color === 0 ? sum : -sum
        }
        // Endgame without resistance: push the king to the edge and come closer
        if (phase < 9 && (score > 350 || score < -350)) {
            const loser = score > 0 ? 1 : 0, k = kings[loser], o = kings[1 - loser]
            const file = k & 7, rank = k >> 4
            const edge = (file > 3 ? file - 4 : 3 - file) + (rank > 3 ? rank - 4 : 3 - rank)
            const near = 14 - Math.abs(file - (o & 7)) - Math.abs(rank - (o >> 4))
            score += (loser ? 1 : -1) * (edge * 10 + near * 4)
        }
        return score * sign + 8 | 0
    }

    // --- Search ---

    function pick(at, end) {
        let best = at
        for (let i = at + 1; i < end; i++) if (order[i] > order[best]) best = i
        const move = moves[best], value = order[best]
        moves[best] = moves[at]; order[best] = order[at]
        moves[at] = move; order[at] = value
        return move
    }

    // quiescence search: computes capture sequences to the end
    function quiet(alpha, beta, ply, start) {
        nodes++
        const stand = evaluate(alpha, beta)
        if (hasty || ply > 60) return stand
        if (stand >= beta) return stand
        if (stand > alpha) alpha = stand
        let best = stand
        const end = generate(moves, start, true), them = 1 - pos.side
        for (let i = start; i < end; i++) {
            const move = moves[i]
            order[i] = PRICE[move >> 14 & 7] * 16 + PRICE[move >> 18 & 7] - (board[move & 127] & 7)
        }
        const behind = pos.side ? -16 : 16      // opposing pawns cover from there
        for (let i = start; i < end; i++) {
            const move = pick(i, end), target = move >> 7 & 127, prize = PRICE[move >> 14 & 7], promotion = move >> 18 & 7
            if (!promotion) {
                if (stand + prize + 150 < alpha) continue
                if (prize + 60 < PRICE[board[move & 127] & 7]) {
                    const guard = them * 8 + PAWN, a = target + behind - 1, b = target + behind + 1
                    if ((a & 0x88) === 0 && board[a] === guard || (b & 0x88) === 0 && board[b] === guard) continue
                }
            }
            if (make(move)) {
                const score = -quiet(-beta, -alpha, ply + 1, end)
                unmake()
                if (score > best) {
                    best = score
                    if (score > alpha) alpha = score
                    if (alpha >= beta) break
                }
            } else unmake()
        }
        return best
    }

    function search(depth, alpha, beta, ply, start, mayPass) {
        if ((nodes & 127) === 0 && Date.now() >= deadline) stopped = true
        if (stopped) return 0
        if (pos.clock >= 100 || pos.repeats() > 0 || pos.phase < 2 && pos.bare()) return 0
        const checked = pos.inCheck()
        if (checked) depth++
        if (depth <= 0) return quiet(alpha, beta, ply, start)
        nodes++
        if (alpha < -MATE + ply) alpha = -MATE + ply
        if (beta > MATE - ply - 1) beta = MATE - ply - 1
        if (alpha >= beta) return alpha

        const slot = pos.low & MASK, open = beta - alpha > 1
        let hint = 0
        if (tableKey[slot] === pos.high && tableInfo[slot] !== 0) {
            const info = tableInfo[slot], bound = info & 3
            hint = tableMove[slot]
            if (info >> 2 >= depth && !open) {
                let known = tableScore[slot]
                if (known > SURE) known -= ply
                else if (known < -SURE) known += ply
                if (bound === EXACT || bound === LOWER && known >= beta || bound === UPPER && known <= alpha) return known
            }
        }
        let hopeless = false
        if (!checked && !open && beta < SURE && beta > -SURE) {
            const stand = evaluate(alpha, beta)
            if (depth <= 3 && stand - 110 * depth >= beta) return stand
            // Null move: if the position stays too good even without an own move, that is enough.
            if (mayPass && depth >= 3 && stand >= beta && pos.phase > 2) {
                pos.pass()
                const score = -search(depth - 3 - (depth > 6 ? 1 : 0), -beta, 1 - beta, ply + 1, start, false)
                pos.unpass()
                if (stopped) return 0
                if (score >= beta) return score > SURE ? beta : score
            }
            hopeless = depth <= 2 && stand + 140 * depth < alpha
        }

        const end = generate(moves, start, false), first = killers[ply * 2], second = killers[ply * 2 + 1]
        for (let i = start; i < end; i++) {
            const move = moves[i], victim = move >> 14 & 7
            order[i] = move === hint ? 1e9 : victim !== 0 || move >> 18 & 7
                ? 1e7 + PRICE[victim] * 16 + PRICE[move >> 18 & 7] - (board[move & 127] & 7)
                : move === first ? 9e6 : move === second ? 8e6 : history[board[move & 127] * 128 + (move >> 7 & 127)]
        }
        let best = -INFINITE, chosen = 0, played = 0, bound = UPPER
        for (let i = start; i < end; i++) {
            const move = pick(i, end), calm = (move >> 14 & 15) === 0 && (move >> 18 & 7) === 0
            if (hopeless && calm && played > 0) continue
            if (!make(move)) { unmake(); continue }
            played++
            let score
            if (played === 1) score = -search(depth - 1, -beta, -alpha, ply + 1, end, true)
            else {
                const less = calm && !checked && depth >= 3 && played > 3 ? (played > 10 && depth > 4 ? 2 : 1) : 0
                score = -search(depth - 1 - less, -alpha - 1, -alpha, ply + 1, end, true)
                if (score > alpha && less) score = -search(depth - 1, -alpha - 1, -alpha, ply + 1, end, true)
                if (score > alpha && score < beta) score = -search(depth - 1, -beta, -alpha, ply + 1, end, true)
            }
            unmake()
            if (stopped) return 0
            if (score > best) {
                best = score
                chosen = move
                if (score > alpha) { alpha = score; bound = EXACT }
                if (score >= beta) {
                    bound = LOWER
                    if (calm) {
                        const spot = board[move & 127] * 128 + (move >> 7 & 127)
                        history[spot] += depth * depth
                        if (history[spot] > 1e6) for (let k = 0; k < history.length; k++) history[k] = history[k] >> 2
                        if (move !== first) { killers[ply * 2 + 1] = first; killers[ply * 2] = move }
                    }
                    break
                }
            }
        }
        if (played === 0) return checked ? -MATE + ply : 0
        tableKey[slot] = pos.high
        tableMove[slot] = chosen
        tableScore[slot] = best > SURE ? best + ply : best < -SURE ? best - ply : best
        tableInfo[slot] = depth << 2 | bound
        return best
    }

    // --- Order ---

    function begin(order) {
        pos.load(order.fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
        for (const code of order.moves) {
            const move = pos.find(code)
            if (move === null) break
            pos.make(move)
        }
        for (let i = 0; i < 256; i++) killers[i] = 0
        for (let i = 0; i < history.length; i++) history[i] = 0
        for (let i = 0; i < SIZE; i++) tableInfo[i] = 0
        nodes = 0
        const roots = pos.legal()
        job = {
            skill: order.skill, seed: order.seed | 0, roots: roots, scores: filled(roots.length, -INFINITE),
            depth: 1, index: 0, alpha: -INFINITE, best: roots.length ? roots[0] : 0, score: 0, reached: 0,
            spent: 0, stuck: 1, done: roots.length === 0
        }
        random()
        hasty = random() < (order.skill.haste || 0)
        if (roots.length === 1) job.done = true
        else if (order.skill.book && !order.fen) {
            const code = bookMove(order.moves, random())
            const known = roots.filter(move => codeOf(move) === code)
            if (known.length) { job.best = known[0]; job.done = true }
        }
        // With fuzziness only a fixed depth counts, but with a value for every move.
        if (order.skill.noise > 0) job.depth = hasty ? 1 : order.skill.depth
    }

    // Examines a move of the starting position. Returns false if the time is not enough.
    function examine(move, alpha, beta, narrow) {
        make(move)
        let score = narrow ? -search(job.depth - 1, -alpha - 1, -alpha, 1, 0, true) : -search(job.depth - 1, -beta, -alpha, 1, 0, true)
        if (narrow && !stopped && score > alpha) score = -search(job.depth - 1, -beta, -alpha, 1, 0, true)
        unmake()
        if (stopped) return false
        job.scores[job.index] = score
        return true
    }
    function finishDepth() {
        // Best move to the front, the others keep their order
        const at = job.roots.indexOf(job.best)
        job.roots.splice(0, 0, job.roots.splice(at, 1)[0])
        job.reached = job.depth
        job.score = job.alpha
        job.depth++
        job.index = 0
        job.alpha = -INFINITE
        if (job.depth > job.skill.depth || Math.abs(job.score) > SURE || job.spent > job.skill.time * 0.6) job.done = true
    }
    // Chooses at random among the good moves: the greater the fuzziness, the more likely a weaker one.
    function choose() {
        let best = -Infinity
        job.scores.forEach((score, i) => {
            const felt = score - job.skill.noise * Math.log(-Math.log(random() * 0.999998 + 0.000001))
            if (felt > best) { best = felt; job.best = job.roots[i]; job.score = score }
        })
        job.reached = job.depth
        job.done = true
    }

    function step(milliseconds) {
        const begun = Date.now(), noisy = job.skill.noise > 0
        deadline = begun + milliseconds * job.stuck
        stopped = false
        let moved = false
        while (!job.done && !stopped) {
            const move = job.roots[job.index]
            const ok = noisy ? examine(move, Math.max(-INFINITE, job.alpha - 5 * job.skill.noise), INFINITE, false)
                : examine(move, job.alpha, INFINITE, job.index > 0)
            if (!ok) break
            moved = true
            if (job.scores[job.index] > job.alpha) {
                job.alpha = job.scores[job.index]
                if (!noisy) { job.best = move; job.score = job.alpha }
            }
            job.index++
            if (job.index === job.roots.length) { if (noisy) choose(); else finishDepth() }
            if (job.skill.nodes && nodes >= job.skill.nodes) break
            if (Date.now() >= deadline) break
        }
        // If a slice is not enough for a single move, the next one gets longer.
        job.stuck = moved ? 1 : job.stuck * 2
        job.spent += Date.now() - begun
        if (!job.done && (job.spent >= job.skill.time || job.skill.nodes && nodes >= job.skill.nodes)) {
            if (noisy) choose()
            job.done = true
        }
        return { done: job.done, move: job.best ? codeOf(job.best) : "", score: job.score, depth: job.reached, nodes: nodes }
    }

    return { begin: begin, step: step, evaluate: () => evaluate(-INFINITE, INFINITE), position: pos }
}
