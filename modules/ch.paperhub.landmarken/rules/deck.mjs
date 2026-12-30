// Randomness with a start value and the tile pile. The same start value always gives the same game.

import { TILES } from "./tiles.mjs"

// value is the whole state of the randomness, a number from 0 to 2^32 - 1.
export function createRandom(seed) {
    const random = {
        value: seed >>> 0,
        next() {
            random.value = (random.value + 0x6D2B79F5) >>> 0
            let t = random.value
            t = Math.imul(t ^ (t >>> 15), t | 1)
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296
        },
        below(limit) { return Math.floor(random.next() * limit) },
        shuffle(list) {
            const mixed = list.slice()
            for (let i = mixed.length - 1; i > 0; i--) {
                const other = random.below(i + 1), kept = mixed[i]
                mixed[i] = mixed[other]
                mixed[other] = kept
            }
            return mixed
        }
    }
    return random
}

// landscape groups in the order of checking: water before road before mountains before forest
export const GROUPS = [
    { id: "see", name: "Seen", letter: "M" },
    { id: "fluss", name: "Flüsse", letter: "R" },
    { id: "strasse", name: "Strassen", letter: "S" },
    { id: "gebirge", name: "Gebirge", letter: "B" },
    { id: "wald", name: "Wälder", letter: "F" },
    { id: "wiese", name: "Wiesen", letter: "W" }
]

export function groupOf(tile) { return GROUPS.findIndex(group => tile.edges.includes(group.letter)) }

// All tiles lie lined up by group, with and without landmark. They are drawn at equal
// intervals. This way every group hits its share to within one tile.
export function buildStack(random, column, size) {
    const row = []
    for (let group = 0; group < GROUPS.length; group++) {
        for (const special of [false, true]) {
            const part = []
            TILES.forEach((tile, number) => {
                if (groupOf(tile) !== group || (tile.landmark !== null) !== special) return
                for (let n = 0; n < tile.weight[column]; n++) part.push(number)
            })
            for (const number of random.shuffle(part)) row.push(number)
        }
    }
    const offset = random.next(), stack = []
    for (let i = 0; i < size; i++) stack.push(row[Math.floor((i + offset) * row.length / size)])
    return random.shuffle(stack)
}