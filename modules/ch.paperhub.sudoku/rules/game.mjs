
import { PUZZLES } from "./puzzles.mjs";

export const SCHEMA = 1;
export const BOX = 3;
export const SIZE = BOX * BOX;
export const CELL_COUNT = SIZE * SIZE;
export const LEVELS = PUZZLES.length;
const HISTORY_LIMIT = 200;

const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const indices = Array.from({length: CELL_COUNT}, (_, i) => i);
export const row = i => Math.floor(i / SIZE);
export const col = i => i % SIZE;
export const box = i => Math.floor(row(i) / BOX) * BOX + Math.floor(col(i) / BOX);
const groups = [row, col, box].reduce((all, group) => {
    for (let n = 0; n < SIZE; n++) all.push(indices.filter(i => group(i) === n));
    return all;
}, []);

function shuffle(list, pick) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = pick(i + 1);
        const value = list[i];
        list[i] = list[j];
        list[j] = value;
    }
    return list;
}

function axes(pick) {
    const bands = shuffle([0, 1, 2], pick);
    const order = [];
    for (const band of bands) {
        for (const line of shuffle([0, 1, 2], pick)) order.push(band * BOX + line);
    }
    return order;
}

export function cluesFor(level, seed) {
    // The rearrangements preserve the givens, the unique solution and the solving strategy.
    const layouts = PUZZLES[level];
    const source = layouts[seed % layouts.length];
    let random = seed;
    const pick = count => {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        return Math.floor(random / 4294967296 * count);
    };
    const rows = axes(pick);
    const cols = axes(pick);
    const digits = [0].concat(shuffle(indices.slice(0, SIZE).map(i => i + 1), pick));
    const transpose = pick(2) === 1;
    return indices.map(i => {
        const r = rows[transpose ? col(i) : row(i)];
        const c = cols[transpose ? row(i) : col(i)];
        return digits[Number(source[r * SIZE + c])];
    });
}

export function fresh(level, seed, attempt) {
    return {schema: SCHEMA, level, seed, attempt, cells: cluesFor(level, seed), history: [], moves: 0};
}

export function conflicts(cells) {
    const marked = indices.map(() => false);
    for (const group of groups) {
        const first = Array(SIZE + 1).fill(-1);
        for (const i of group) {
            const digit = cells[i];
            if (!digit) continue;
            if (first[digit] < 0) first[digit] = i;
            else {
                marked[i] = true;
                marked[first[digit]] = true;
            }
        }
    }
    return marked;
}

export function solved(cells) {
    return cells.length === CELL_COUNT && cells.every(Boolean) && !conflicts(cells).some(Boolean);
}

export function progress(cells, clues) {
    let filled = 0;
    let total = 0;
    for (const index of indices) if (!clues[index]) {
        total++;
        if (cells[index]) filled++;
    }
    return {filled, total};
}

export function apply(state, action) {
    if (solved(state.cells)) return {error: "solved"};
    const clues = cluesFor(state.level, state.seed);
    const cells = state.cells.slice();
    const history = state.history.slice();
    if (action.type === "undo") {
        const last = history.pop();
        if (!last) return {error: "same"};
        cells[last.index] = last.before;
        return {state: Object.assign({}, state, {cells, history, moves: state.moves + 1}), index: last.index};
    }
    const index = action.index;
    if (action.type !== "enter" || !integer(index, 0, CELL_COUNT - 1) || !integer(action.digit, 0, SIZE))
        return {error: "selected"};
    if (clues[index]) return {error: "given"};
    if (cells[index] === action.digit) return {error: "same"};
    history.push({index, before: cells[index], after: action.digit});
    cells[index] = action.digit;
    return {
        state: Object.assign({}, state, {cells, history: history.slice(-HISTORY_LIMIT), moves: state.moves + 1}),
        index
    };
}

export function parse(payload) {
    try {
        const saved = JSON.parse(payload);
        if (!saved || saved.schema !== SCHEMA || !integer(saved.level, 0, LEVELS - 1) ||
                !integer(saved.seed, 0, 4294967295) || typeof saved.attempt !== "string" ||
                !/^[0-9a-z-]{1,50}$/.test(saved.attempt) || !integer(saved.moves, 0, Number.MAX_SAFE_INTEGER - 1))
            return null;
        const clues = cluesFor(saved.level, saved.seed);
        if (!Array.isArray(saved.cells) || saved.cells.length !== CELL_COUNT ||
                !saved.cells.every((value, index) => integer(value, 0, SIZE) && (!clues[index] || clues[index] === value)) ||
                !Array.isArray(saved.history) || saved.history.length > Math.min(HISTORY_LIMIT, saved.moves))
            return null;

        const before = saved.cells.slice();
        for (let i = saved.history.length - 1; i >= 0; --i) {
            const entry = saved.history[i];
            if (!entry || !integer(entry.index, 0, CELL_COUNT - 1) || clues[entry.index] ||
                    !integer(entry.before, 0, SIZE) || entry.after !== before[entry.index] || entry.before === entry.after)
                return null;
            before[entry.index] = entry.before;
        }
        if (saved.history.length < HISTORY_LIMIT && saved.moves <= HISTORY_LIMIT &&
                before.some((value, index) => value !== clues[index])) return null;
        return saved;
    } catch (error) {
        return null;
    }
}

export function newBook() {
    return {schema: SCHEMA, level: 0, wins: Array(LEVELS).fill(0), best: Array(LEVELS).fill(0), last: ""};
}

export function validBook(book) {
    return book && book.schema === SCHEMA && integer(book.level, 0, LEVELS - 1) &&
        [book.wins, book.best].every(list => Array.isArray(list) && list.length === LEVELS &&
            list.every(n => integer(n, 0, Number.MAX_SAFE_INTEGER - 1))) &&
        book.wins.every((wins, level) => Boolean(wins) === Boolean(book.best[level])) &&
        typeof book.last === "string" && /^[0-9a-z-]{0,50}$/.test(book.last);
}

export function recordWin(book, match) {
    if (book.last === match.attempt) return book;
    const wins = book.wins.slice();
    const best = book.best.slice();
    wins[match.level]++;
    best[match.level] = Math.min(best[match.level] || match.moves, match.moves);
    return Object.assign({}, book, {wins, best, last: match.attempt});
}
