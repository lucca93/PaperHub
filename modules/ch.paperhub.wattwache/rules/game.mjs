export const levels = [
    {name: "Bucht", size: 7, mines: 5},
    {name: "Rinne", size: 9, mines: 12},
    {name: "Sandbank", size: 11, mines: 24}
]
export function fresh(level, name, seed) {
    const size = levels[level].size
    return {level, name, seed, first: -1, cells: Array(size * size).fill(0), moves: 0, outcome: ""}
}
export function neighbours(i, size) {
    const result = []
    if (i >= size) result.push(i - size)
    if (i < size * (size - 1)) result.push(i + size)
    if (i % size) result.push(i - 1)
    if (i % size < size - 1) result.push(i + 1)
    return result
}
export function shoals(s) {
    const config = levels[s.level], hazards = Array(s.cells.length).fill(false)
    if (s.first < 0) return hazards
    const safe = neighbours(s.first, config.size).concat(s.first)
    const pool = hazards.map((_, i) => i).filter(i => !safe.includes(i))
    let seed = s.seed
    for (let n = 0; n < config.mines; n++) {
        seed = (1664525 * seed + 1013904223) >>> 0
        const pick = Math.floor(seed / 4294967296 * pool.length)
        hazards[pool[pick]] = true
        pool.splice(pick, 1)
    }
    return hazards
}
export function count(s, hazards, i) {
    return neighbours(i, levels[s.level].size).filter(k => hazards[k]).length
}
export function apply(state, i, mark) {
    if (state.outcome || !Number.isInteger(i) || i < 0 || i >= state.cells.length)
        return {error: "Wähle ein verdecktes Feld."}
    const cell = state.cells[i]
    if (cell === 1) return {error: "Dieses Feld ist bereits erkundet."}
    if (!mark && cell === 2) return {error: "Entferne zuerst die Boje."}
    const s = Object.assign({}, state, {cells: state.cells.slice(), moves: state.moves + 1})
    if (mark) {
        s.cells[i] = cell === 2 ? 0 : 2
        return s
    }
    if (s.first < 0) s.first = i
    const hazards = shoals(s)
    if (hazards[i]) { s.outcome = "Mine"; s.cells[i] = 3; return s }
    const todo = [i]
    while (todo.length) {
        const k = todo.pop()
        if (s.cells[k] !== 0) continue
        s.cells[k] = 1
        if (!count(s, hazards, k)) todo.push(...neighbours(k, levels[s.level].size))
    }
    if (s.cells.filter(c => c === 1).length === s.cells.length - levels[s.level].mines) s.outcome = "Sieg"
    return s
}
export function parse(payload) {
    try {
        const s = JSON.parse(payload), config = levels[s.level]
        if (!Number.isInteger(s.level) || !config || typeof s.name !== "string" || !s.name.trim() || s.name.length > 14 ||
            !Number.isInteger(s.seed) || s.seed < 0 || s.seed > 4294967295 || !Array.isArray(s.cells) ||
            s.cells.length !== config.size * config.size || !Number.isInteger(s.first) ||
            s.first < -1 || s.first >= s.cells.length || !Number.isSafeInteger(s.moves) || s.moves < 0 ||
            !["", "Sieg", "Mine"].includes(s.outcome)) return null
        const hazards = shoals(s)
        if (!s.cells.every((v,i) => [0,1,2,3].includes(v) && (v !== 1 || (s.first >= 0 && !hazards[i])) && (v !== 3 || hazards[i]))) return null
        const hits = s.cells.filter(v => v === 3).length
        if (hits !== (s.outcome === "Mine" ? 1 : 0) || (s.first >= 0 && s.cells[s.first] !== 1) ||
            (s.cells.filter(v => v === 1).length === s.cells.length - config.mines) !== (s.outcome === "Sieg")) return null
        return s
    } catch (error) { return null }
}
