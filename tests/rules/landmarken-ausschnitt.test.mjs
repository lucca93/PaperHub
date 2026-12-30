// Map section: calculation from parts/view.mjs. The games below are recorded, later rule changes do not affect them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELDS, STEPS, TOUCH, boxOf, cellAt, place, reveal, scaled, sees, whole } from '../../modules/ch.paperhub.landmarken/parts/view.mjs';

const win = { width: 1420, height: 1152 };          // Window of the game
const read = text => text.match(/../g).map(pair => ({ x: parseInt(pair[0], 16), y: parseInt(pair[1], 16) }));
// Players, start map, placed tiles in order: x and y each as a hexadecimal digit
const GAMES = [
    [2, '778776677868', '6657699758565949a7473736a696a86ab6b727c7'],
    [2, '778776677868', '9766965756588879a77a75659864b746a869478ab699b8b56aa559a437c6'],
    [4, '778776677868', '9757588866799647753769a7b78584595a898a748373985b658b7a6b995595499a9bab468c7c7d6ca845a67e44bb6da56e72b66a54b534b453248625'],
    [2, '778776677868', '578866977989968a9a75a78699475869599565747a8446945537a66a5449a5a4b7a87b834573aa7ca3828c8b'],
    [4, '778776677868', '6697795758697a6575a774857364899599a8724756869655379a98a93682aa484983354534b7b6c7382627b825b5a6b91728247b59295a8171928ad7b45b9380a4076b197ca58cc6c463d6d8ab9b7d549116a35c61bb091a'],
    [4, '777678888767', '7586857498976584a866569546559957a794b758898a68a579478b698354b8966a64633659a96b627b72b6715a2635b9aa5b279a825317349b284443c7071852817048c9497c5c9cb59360a38042a2b319923809291a5d33']
].map(([people, start, turns]) => ({ people, start: read(start), turns: read(turns) }));

function around(tiles) {
    const laid = new Set(tiles.map(t => t.x + '.' + t.y)), found = new Map();
    for (const t of tiles) for (const [x, y] of [[t.x, t.y - 1], [t.x + 1, t.y], [t.x, t.y + 1], [t.x - 1, t.y]]) {
        if (x >= 0 && y >= 0 && x < FIELDS && y < FIELDS && !laid.has(x + '.' + y)) found.set(x + '.' + y, { x, y });
    }
    return [...found.values()];
}

test('the map stays calm: in fewer than 10 of 100 turns it moves by itself', () => {
    let alone = 0, turns = 0;
    for (const game of GAMES) {
        const tiles = game.start.slice();
        let view = whole(tiles, win);
        game.turns.forEach((cell, at) => {
            const own = at % game.people === 0;
            if (own) {
                view = reveal(view, around(tiles), tiles, win, false);
                for (const spot of around(tiles)) assert.ok(sees(view, boxOf([spot]), win), 'ein mögliches Feld liegt ausserhalb');
                const x = view.x + (cell.x + 0.5) * view.unit, y = view.y + (cell.y + 0.5) * view.unit;
                if (view.unit < TOUCH) view = scaled(view, 150, x, y, win);
            }
            tiles.push(cell);
            turns++;
            if (own) return;
            const next = reveal(view, [cell], tiles, win, false);
            if (next !== view) alone++;
            view = next;
            assert.ok(sees(view, boxOf([cell]), win), 'das neue Plättchen liegt ausserhalb');
        });
    }
    assert.ok(alone / turns < 0.1, `${alone} von ${turns} Zügen`);
});

test('a chosen scale stays while the new tile fits, and the map moves by about half a window', () => {
    const tiles = GAMES[4].start.concat(GAMES[4].turns.slice(0, 40));
    for (const unit of [150, 210, 270]) {
        const view = place(unit, 30, 30, win), away = { x: 9, y: 12 }, next = reveal(view, [away], tiles, win, true);
        assert.equal(next.unit, unit);
        assert.ok(sees(next, boxOf([away]), win));
        assert.ok(view.y - next.y >= win.height / 4, `${unit}: ${view.y - next.y}`);
        assert.equal(reveal(next, [away], tiles, win, true), next);
    }
});

test('scaling keeps the touched field under the finger, and the sheet never leaves the window', () => {
    for (const from of STEPS) for (const to of STEPS) for (const [px, py] of [[700, 600], [10, 10], [1410, 1140]]) {
        const view = place(from, -400, -300, win), cell = cellAt(view, px, py), next = scaled(view, to, px, py, win);
        if (!cell) continue;
        const x = next.x + (cell.x + 0.5) * to, y = next.y + (cell.y + 0.5) * to;
        assert.ok(x > -to / 2 && x < win.width + to / 2 && y > -to / 2 && y < win.height + to / 2, `${from} auf ${to} bei ${px}, ${py}`);
        assert.ok(next.x <= 30 && next.x + FIELDS * to >= win.width - 30 || FIELDS * to + 60 <= win.width);
    }
});

test('the whole map fits, also when it fills the sheet', () => {
    const full = [];
    for (let x = 0; x < FIELDS; x++) for (let y = 0; y < FIELDS; y++) full.push({ x, y });
    for (const size of [win, { width: 622, height: 500 }, { width: 1528, height: 1908 }]) {
        for (const tiles of [full, [{ x: 7, y: 7 }], [{ x: 0, y: 0 }, { x: 14, y: 14 }], ...GAMES.map(game => game.start.concat(game.turns))]) for (const room of [0, 1]) {
            assert.ok(sees(whole(tiles, size, room), boxOf(tiles, 1), size));
        }
    }
});
