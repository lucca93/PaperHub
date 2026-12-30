export const SCHEMA = 1
export const RANKS = 13
export const SUITS = 4
export const SIZE = RANKS * SUITS
export const COLUMNS = 7
export const suit = card => Math.floor(card / RANKS)
export const rank = card => card % RANKS + 1
export const top = pile => pile[pile.length - 1]
export const score = state => state.home.reduce((sum, n) => sum + n, 0)
const fits = (card, below) => rank(card) + 1 === rank(below) && suit(card) % 2 !== suit(below) % 2

export function fresh(seed) {
    let random = seed >>> 0
    const deck = Array.from({length: SIZE}, (_, i) => i)
    for (let i = deck.length - 1; i > 0; i--) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0
        const j = Math.floor(random / 4294967296 * (i + 1))
        const swap = deck[i]
        deck[i] = deck[j]
        deck[j] = swap
    }
    const columns = Array.from({length: COLUMNS}, (_, i) => deck.splice(0, i + 1))
    return {seed: seed >>> 0, columns, hidden: columns.map(p => p.length - 1),
            stock: deck, waste: [], home: [0, 0, 0, 0], moves: 0}
}

const indexIn = (i, count) => Number.isInteger(i) && i >= 0 && i < count
const validCard = c => indexIn(c, SIZE)
export function valid(s) {
    if (!s || !indexIn(s.seed, 4294967296) || !Number.isSafeInteger(s.moves) || s.moves < 0 ||
        ![s.stock, s.waste, s.home, s.columns, s.hidden].every(Array.isArray) ||
        s.columns.length !== COLUMNS || s.hidden.length !== COLUMNS || s.home.length !== SUITS) return false
    const cards = s.stock.concat(s.waste)
    for (let i = 0; i < SUITS; i++) {
        if (!indexIn(s.home[i], RANKS + 1)) return false
        for (let r = 0; r < s.home[i]; r++) cards.push(i * RANKS + r)
    }
    for (let i = 0; i < COLUMNS; i++) {
        const pile = s.columns[i], start = s.hidden[i]
        if (!Array.isArray(pile) || !indexIn(start, Math.max(pile.length, 1)) || start > i) return false
        for (let j = start + 1; j < pile.length; j++) if (!fits(pile[j], pile[j - 1])) return false
        for (const card of pile) cards.push(card)
    }
    return cards.length === SIZE && cards.every(validCard) && new Set(cards).size === SIZE
}

// Sources: 0–6 columns, 7 waste. Targets: 0–6 columns, then four foundations.
export function apply(state, from, to) {
    const next = JSON.parse(JSON.stringify(state))
    if (from === "draw") {
        if (next.stock.length) next.waste.push(next.stock.pop())
        else if (next.waste.length) next.stock = next.waste.splice(0).reverse()
        else return {error: "emptyStock"}
    } else {
        if (!indexIn(from, COLUMNS + 1) || !indexIn(to, COLUMNS + SUITS) || (from < COLUMNS && from === to))
            return {error: "choose"}
        const waste = from === COLUMNS
        const pile = waste ? next.waste : next.columns[from]
        if (!pile.length) return {error: "empty"}
        if (to >= COLUMNS) {
            const family = to - COLUMNS, card = top(pile)
            if (suit(card) !== family || rank(card) !== next.home[family] + 1) return {error: "family"}
            pile.pop()
            next.home[family]++
        } else {
            const target = next.columns[to]
            let first = waste ? pile.length - 1 : next.hidden[from]
            while (first < pile.length && !(target.length ? fits(pile[first], top(target)) : rank(pile[first]) === RANKS)) first++
            if (first === pile.length) return {error: target.length ? "alternate" : "king"}
            next.columns[to] = target.concat(pile.splice(first))
        }
        if (!waste && pile.length && pile.length === next.hidden[from]) next.hidden[from]--
    }
    next.moves++
    return {state: next}
}

export function parse(payload) {
    try {
        const data = JSON.parse(payload)
        if (valid(data.current) && (data.previous === null ||
            (valid(data.previous) && data.previous.seed === data.current.seed &&
             data.previous.moves + 1 === data.current.moves))) return data
    } catch (error) {}
    return null
}
