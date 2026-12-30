
import assert from "node:assert/strict";
import test from "node:test";
import * as Rules from "../../modules/ch.paperhub.sudoku/rules/game.mjs";
import {PUZZLES} from "../../modules/ch.paperhub.sudoku/rules/puzzles.mjs";
import {recognize} from "../../modules/ch.paperhub.sudoku/rules/handwriting.mjs";

const digits = Array.from({length: Rules.SIZE}, (_, i) => i + 1);
const indexList = Array.from({length: Rules.CELL_COUNT}, (_, i) => i);
const units = [
    ...digits.map(row => indexList.filter(i => Math.floor(i / 9) + 1 === row)),
    ...digits.map(column => indexList.filter(i => i % 9 + 1 === column)),
    ...digits.map(block => indexList.filter(i => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3) + 1 === block))
];

function solutions(clues) {
    const grid = clues.slice();
    const result = [];
    function search() {
        let candidates = null;
        let best = -1;
        for (const i of indexList) {
            if (grid[i]) continue;
            const used = new Set(units.filter(unit => unit.includes(i)).flatMap(unit => unit.map(j => grid[j])));
            const available = digits.filter(digit => !used.has(digit));
            if (!available.length) return;
            if (!candidates || available.length < candidates.length) {
                best = i;
                candidates = available;
            }
            if (candidates.length === 1) break;
        }
        if (best < 0) {
            result.push(grid.slice());
            return;
        }
        for (const digit of candidates) {
            grid[best] = digit;
            search();
            grid[best] = 0;
            if (result.length >= 2) break;
        }
    }
    search();
    return result;
}

function first(seed = 42) {
    return Rules.fresh(0, seed, "test-id");
}

test("every source and several shuffled boards per level have one solution", () => {
    for (const [level, variants] of PUZZLES.entries()) {
        const seen = new Set();
        for (const variant of variants) {
            assert.match(variant, /^[0-9]{81}$/);
            const base = Array.from(variant, Number);
            assert.equal(solutions(base).length, 1, variant);
        }
        for (const seed of [0, 1, 2, 3, 4, 50, 100001, 4294967295]) {
            const clues = Rules.cluesFor(level, seed);
            assert.equal(solutions(clues).length, 1, String(seed));
            seen.add(clues.join(""));
        }
        assert.equal(seen.size, 8);
    }
});

test("the easy puzzles can all be finished with naked singles", () => {
    for (const variant of PUZZLES[0]) {
        const grid = Array.from(variant, Number);
        let changed = true;
        while (changed && grid.includes(0)) {
            changed = false;
            for (const i of indexList) {
                if (grid[i]) continue;
                const seen = units.filter(unit => unit.includes(i)).flatMap(unit => unit.map(j => grid[j]));
                const options = digits.filter(digit => !seen.includes(digit));
                if (options.length === 1) {
                    grid[i] = options[0];
                    changed = true;
                }
            }
        }
        assert.ok(Rules.solved(grid));
    }
});

test("givens cannot change and conflicts mark both cells in each type of group", () => {
    const state = first();
    const digit = state.cells.find(Boolean);
    assert.equal(Rules.apply(state, {type: "enter", index: state.cells.indexOf(digit), digit: 0}).error, "given");
    for (const index of [-1, 81, 2.5])
        assert.ok(Rules.apply(state, {type: "enter", index, digit: 4}).error);
    for (const second of [8, 72, 20]) {
        const grid = Array(81).fill(0);
        grid[0] = 5;
        grid[second] = 5;
        assert.deepEqual(Rules.conflicts(grid).flatMap((value, i) => value ? [i] : []), [0, second]);
    }
});

test("entries, overwrites, erasing and undo are immutable, reversible and saved", () => {
    const state = first();
    const index = state.cells.indexOf(0);
    const entered = Rules.apply(state, {type: "enter", index, digit: 2}).state;
    const replaced = Rules.apply(entered, {type: "enter", index, digit: 8}).state;
    const erased = Rules.apply(replaced, {type: "enter", index, digit: 0}).state;
    assert.equal(state.cells[index], 0);
    assert.equal(entered.cells[index], 2);
    assert.equal(replaced.cells[index], 8);
    assert.equal(erased.cells[index], 0);
    assert.deepEqual(Rules.parse(JSON.stringify(erased)), erased);
    let current = erased;
    for (const expected of [8, 2, 0]) {
        current = Rules.apply(current, {type: "undo"}).state;
        assert.equal(current.cells[index], expected);
    }
    assert.equal(current.moves, 6);
    assert.equal(Rules.progress(current.cells, state.cells).filled, 0);
    assert.deepEqual(Rules.parse(JSON.stringify(current)), current);
});

test("a full board with duplicates stays active until the final correction", () => {
    const initial = first();
    const [answer] = solutions(initial.cells);
    let board = initial;
    const last = initial.cells.lastIndexOf(0);
    for (const index of indexList.filter(i => !initial.cells[i])) {
        const digit = index === last ? answer[index] % Rules.SIZE + 1 : answer[index];
        board = Rules.apply(board, {type: "enter", index, digit}).state;
    }
    assert.equal(Rules.solved(board.cells), false);
    const result = Rules.apply(board, {type: "enter", index: last, digit: answer[last]}).state;
    assert.ok(Rules.solved(result.cells));
    assert.equal(Rules.apply(result, {type: "undo"}).error, "solved");
    assert.deepEqual(Rules.parse(JSON.stringify(result)), result);
    const book = Rules.recordWin(Rules.newBook(), result);
    assert.ok(Rules.validBook(book));
    assert.equal(book.wins[0], 1);
    assert.equal(book.best[0], result.moves);
    assert.equal(Rules.recordWin(book, result), book);
    const better = Rules.recordWin(book, {...result, attempt: "second", moves: result.moves - 1});
    assert.equal(better.wins[0], 2);
    assert.equal(better.best[0], result.moves - 1);
});

test("malformed, newer and inconsistent data cannot be loaded", () => {
    assert.equal(Rules.parse("{"), null);
    const state = first();
    const index = state.cells.indexOf(0);
    const given = state.cells.findIndex(Boolean);
    const corruptClue = state.cells.slice();
    corruptClue[given] = 0;
    for (const variant of [
        {...state, schema: 2},
        {...state, level: -1},
        {...state, seed: 4294967296},
        {...state, cells: corruptClue},
        {...state, cells: [0]},
        {...state, history: [{index, before: 1, after: 6}], moves: 1},
        {...state, attempt: ""}
    ]) assert.equal(Rules.parse(JSON.stringify(variant)), null);
    assert.equal(Rules.validBook({...Rules.newBook(), wins: [1, 0, 0]}), false);
});

test("handwriting recognizes varied single and multiple stroke digits", () => {
    const drawings = [
        [[[23, 28], [47, 10], [45, 51], [43, 102]]],
        [[[8, 26], [17, 10], [40, 5], [59, 12], [61, 31], [43, 58], [13, 94], [61, 97]]],
        [[[8, 12], [32, 4], [55, 10], [60, 23], [52, 39], [37, 48], [57, 56], [66, 72], [55, 93], [31, 101], [8, 94]]],
        [[[43, 5], [18, 40], [6, 61], [69, 62]], [[53, 18], [51, 74], [52, 103]]],
        [[[62, 5], [19, 5], [10, 44], [30, 39], [57, 46], [66, 65], [59, 86], [37, 97], [14, 93]]],
        [[[61, 8], [41, 8], [20, 27], [10, 50], [11, 80], [27, 96], [46, 96], [61, 81], [63, 60], [44, 49], [25, 50], [11, 62]]],
        [[[9, 7], [67, 7], [45, 49], [23, 100]], [[19, 55], [64, 56]]],
        [[[37, 50], [19, 39], [10, 20], [23, 8], [49, 7], [63, 25], [52, 41], [37, 50], [16, 62], [7, 80], [19, 96], [44, 102], [63, 90], [67, 74], [52, 59], [37, 50]]],
        [[[60, 43], [47, 52], [27, 54], [12, 41], [10, 20], [24, 7], [44, 7], [60, 21], [64, 43], [60, 70], [46, 90], [31, 100]]]
    ];
    for (let i = 0; i < drawings.length; i++) {
        const points = drawings[i].map(stroke => stroke.map(([x, y]) => ({x: 18 + x * 1.1, y: 11 + y * 1.1})));
        assert.equal(recognize(points), i + 1);
        assert.equal(recognize(points.map(stroke => stroke.slice().reverse()).reverse()), i + 1);
    }
    assert.equal(recognize([[{x: 10, y: 10}]]), 0);
    assert.equal(recognize([[{x: 10, y: 10}, {x: 30, y: 10}, {x: 70, y: 10}]]), 0);
    assert.equal(recognize([[{x: 10, y: 10}, {x: 80, y: 10}, {x: 80, y: 80}, {x: 10, y: 80}, {x: 10, y: 10}]]), 0);
});
