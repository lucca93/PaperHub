// Ownership 0 and 1 follows the players, the colour is independent of it.
export const EMPTY = -1, WALL = -2, SCHEMA = 1
export const sizes = [6, 8, 10, 12], lengths = [1, 3, 5, 7], maxRounds = 99
export const limits = [0, 5, 10, 20, 30], directions = [
    [-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]
]
export function defaults() {
    return { names: ["Person 1", "Person 2"], n: 8, layout: 0, walls: false, skin: 0, swap: false,
        start: 0, rounds: 1, custom: false, minutes: 0, hints: true, counts: true, last: true,
        changed: true, undo: true, confirm: true, rotate: false, handoff: false }
}
export function between(v, min, max) { return Number.isInteger(v) && v >= min && v <= max }
export function nameOK(v) { return typeof v === "string" && v.length <= 14 && v.trim() === v && !!v && !/[\x00-\x1f]/.test(v) }
export function valid(o) {
    const base = defaults()
    return o && Array.isArray(o.names) && o.names.length === 2 && o.names.every(nameOK)
        && o.names[0] !== o.names[1] && sizes.includes(o.n) && between(o.layout,0,2)
        && between(o.skin,0,4) && between(o.start,0,2) && limits.includes(o.minutes)
        && (o.custom ? between(o.rounds,1,maxRounds) : lengths.includes(o.rounds))
        && Object.keys(base).every(k => typeof o[k] === typeof base[k])
}

export function opening(o) {
    const n = o.n, h = n / 2, cells = new Array(n*n).fill(EMPTY)
    if (o.walls) for (const y of [1,n-2]) for (const x of [1,n-2]) cells[y*n+x] = WALL
    for (let y = -1; y <= 0; y++) for (let x = -1; x <= 0; x++) {
        const light = o.layout === 1 ? y === -1 : o.layout === 2 ? x === -1 : x === y
        cells[(h+y)*n+h+x] = Number(light !== o.swap)
    }
    return cells
}

// Only with your own closing disc is the whole line taken over.
export function flips(cells,n,p,i) {
    const found = []
    if (!between(i,0,n*n-1) || cells[i] !== EMPTY) return found
    for (const [dx,dy] of directions) {
        const before = found.length
        let x = i%n+dx, y = Math.floor(i/n)+dy
        while (x>=0 && x<n && y>=0 && y<n && cells[y*n+x] === 1-p) {
            found.push(y*n+x)
            x += dx
            y += dy
        }
        if (x<0 || x>=n || y<0 || y>=n || cells[y*n+x] !== p) found.length = before
    }
    return found
}
export function legal(cells,n,p) {
    const options = {}
    for (let i=0; i<cells.length; i++) {
        if (cells[i] !== EMPTY) continue
        const take = flips(cells,n,p,i)
        if (take.length) options[i] = take
    }
    return options
}
function position(o,cells,turn,moves,changed) {
    let targets = legal(cells,o.n,turn), passed = -1
    if (!Object.keys(targets).length) {
        passed = turn
        turn = 1-turn
        targets = legal(cells,o.n,turn)
    }
    const over = !Object.keys(targets).length
    const count = [0,0]
    let free = 0
    for (const v of cells) {
        if (v === EMPTY) free++
        else if (v >= 0) count[v]++
    }
    return {cells,turn,moves,changed,targets,passed: over ? -1 : passed,over,count,free}
}
export function begin(o,seed,first,previous) {
    const results = previous || []
    const starter = first === undefined ? (o.start === 2 ? seed % 2 : o.start) : first
    const lead = (starter + results.length) % 2
    return Object.assign({o,seed,starter,results,lead,ms:o.minutes*60000,timeout:false},
        position(o,opening(o),lead,[],[]))
}
export function apply(s,i) {
    if (s.over) return {error:"over"}
    if (!between(i,0,s.cells.length-1)) return {error:"outside"}
    if (s.cells[i] !== EMPTY) return {error:s.cells[i] === WALL ? "wall" : "occupied"}
    const take = flips(s.cells,s.o.n,s.turn,i)
    if (!take.length) return {error:"open"}
    const cells = s.cells.slice()
    cells[i] = s.turn
    for (const at of take) cells[at] = s.turn
    return {state:Object.assign({},s,position(s.o,cells,1-s.turn,s.moves.concat(i),take))}
}
export function elapsed(s,delta) {
    if (!s.o.minutes || s.over || !(delta>0)) return s
    const ms = Math.max(0,s.ms-Math.floor(delta))
    return Object.assign({},s,{ms},ms ? {} : {over:true,timeout:true,targets:{},passed:-1})
}
export function roundResult(s) { return {count:s.count,timeout:s.timeout} }
export function winner(count) { return count[0] === count[1] ? -1 : Number(count[1] > count[0]) }
export function totals(s) {
    const rounds = s.over ? s.results.concat(roundResult(s)) : s.results
    const points = [0,0], wins = [0,0], stones = [0,0]
    for (const r of rounds) {
        const w = winner(r.count)
        if (w === -1) { points[0] += 0.5; points[1] += 0.5 }
        else { points[w]++; wins[w]++ }
        for (let p=0;p<2;p++) stones[p] += r.count[p]
    }
    const finished = rounds.length >= s.o.rounds || (!s.o.custom && Math.max(...points) > s.o.rounds/2)
    return {rounds,points,wins,stones,draws:rounds.length-wins[0]-wins[1],finished}
}
export function next(s) {
    return s.over && !totals(s).finished ? begin(s.o,s.seed,s.starter,totals(s).rounds) : null
}
// When loading, accept only the move sequence. Derive board, turn and result anew.
export function replay(s,length) {
    let state = begin(s.o,s.seed,s.starter,s.results)
    for (let i=0;i<length;i++) {
        state = apply(state,s.moves[i]).state
        if (!state) return null
    }
    return state
}
export function undo(s) {
    if (!s.o.undo || !s.moves.length || s.over) return null
    return Object.assign(replay(s,s.moves.length-1),{ms:s.ms})
}
export function encode(s) {
    const {o,seed,starter,results,moves,ms} = s
    return JSON.stringify({schema:SCHEMA,o,seed,starter,results,moves,ms})
}
export function parse(raw) {
    try {
        const s = JSON.parse(raw)
        if (s.schema !== SCHEMA || !valid(s.o) || !between(s.seed,0,Number.MAX_SAFE_INTEGER)
            || !between(s.starter,0,1) || !between(s.ms,0,s.o.minutes*60000)
            || !Array.isArray(s.moves) || s.moves.length>s.o.n*s.o.n-4
            || !Array.isArray(s.results) || s.results.length>=s.o.rounds) return null
        const cap = s.o.n*s.o.n-(s.o.walls ? 4 : 0)
        if (!s.results.every(r => typeof r.timeout === "boolean" && (!r.timeout || s.o.minutes)
            && Array.isArray(r.count) && r.count.length===2 && r.count.every(x => between(x,0,cap))
            && between(r.count[0]+r.count[1],4,cap)) || totals(s).finished) return null
        const state = replay(s,s.moves.length)
        if (!state || (state.over && s.o.minutes && !s.ms)) return null
        return Object.assign(elapsed(state,state.ms-s.ms),{ms:s.ms})
    } catch (err) { return null }
}
