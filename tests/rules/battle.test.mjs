import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Rules, EXPECTED, COMBINATIONS, prng, ok, refused, battle, shoot, playOut, secretFleets, snapshot, toBattle
} from './helpers.mjs';

// compact: cruiser A1-D1, submarine A3-C3, corvette A5-B5, speedboat A7-B7
const ROWS = [[0, 0, false], [2, 0, false], [4, 0, false], [6, 0, false]];
const SHIP_CELLS = [0, 1, 2, 3, 16, 17, 18, 32, 33, 48, 49];

function rowsGame(options) {
    return battle(Object.assign({ variant: 'kompakt', names: ['Anna', 'Ben'] }, options), 1, [ROWS, ROWS]);
}

test('the start of a battle', () => {
    const view = rowsGame({ first: 1 }).publicView();
    assert.equal(view.phase, 'gefecht');
    assert.equal(view.turn, 1);
    assert.equal(view.first, 1);
    assert.equal(view.placing, -1);
    assert.equal(view.round, 1);
    assert.equal(view.winner, -1);
    assert.equal(view.last, null);
    assert.equal(view.fleets, null);
    assert.deepEqual(view.log, []);
    assert.deepEqual(view.waters.map(water => water.owner), [0, 1]);
    for (const water of view.waters) {
        assert.deepEqual(water.cells, new Array(64).fill(0));
        assert.deepEqual(water.sunkShips, []);
        assert.equal(water.remaining, 4);
        assert.ok(water.fleet.every(ship => ship.sunk === false));
    }
    assert.deepEqual(view.stats[0], { shots: 0, hits: 0, misses: 0, accuracy: 0, sunk: 0 });
});

test('turn rule wechsel: the turn changes after every valid shot', () => {
    const session = rowsGame({ first: 0 });
    assert.equal(ok(shoot(session, 0)).result, 'treffer');
    assert.equal(session.publicView().turn, 1);
    assert.equal(session.publicView().round, 1);
    assert.equal(ok(shoot(session, 63)).result, 'wasser');
    assert.equal(session.publicView().turn, 0);
    assert.equal(session.publicView().round, 2);
    const view = session.publicView();
    assert.equal(view.waters[1].cells[0], 2, 'shots of Anna appear in the waters of Ben');
    assert.equal(view.waters[0].cells[63], 1);
    assert.equal(view.waters[0].cells[0], 0);
});

test('turn rule treffer: hits and sinkings keep the turn', () => {
    const session = rowsGame({ first: 0, turnRule: 'treffer' });
    assert.equal(ok(shoot(session, 32)).result, 'treffer');
    assert.equal(session.publicView().turn, 0);
    const sunk = ok(shoot(session, 33));
    assert.equal(sunk.result, 'versenkt');
    assert.deepEqual([sunk.kind, sunk.name, sunk.length], ['korvette', 'Korvette', 2]);
    assert.equal(session.publicView().turn, 0);
    assert.equal(session.publicView().round, 1);
    assert.equal(ok(shoot(session, 63)).result, 'wasser');
    assert.equal(session.publicView().turn, 1);
    assert.equal(ok(shoot(session, 63)).result, 'wasser');
    assert.equal(session.publicView().turn, 0);
    assert.equal(session.publicView().round, 2);
});

test('invalid, stale and repeated shots never cost a turn', () => {
    const session = rowsGame({ first: 0 });
    const first = session.publicView().revision;
    ok(session.fire(5, first));
    let before = snapshot(session);
    refused(session.fire(6, first), 'veraltet'); // second half of a double tap
    refused(session.fire(5, first), 'veraltet');
    assert.equal(snapshot(session), before);

    let revision = session.publicView().revision;
    for (const bad of [NaN, Infinity, -1, 64, 1.5, '5', '', null, undefined, {}, [], [5], true, Symbol('x')]) {
        refused(session.fire(bad, revision), 'ungueltig');
        refused(session.fire(9, bad), 'veraltet');
    }
    refused(session.fire(9), 'veraltet');
    refused(session.fire(9, String(revision)), 'veraltet');
    refused(session.fire(9, revision + 1), 'veraltet');
    assert.equal(snapshot(session), before);

    ok(session.fire(5, revision)); // Ben may fire at the same coordinate in other waters
    revision = session.publicView().revision;
    before = snapshot(session);
    const repeated = refused(session.fire(5, revision), 'beschossen');
    assert.deepEqual(Object.keys(repeated).sort(), ['message', 'ok', 'reason', 'result']);
    assert.equal(snapshot(session), before);
    assert.equal(session.publicView().turn, 0);
});

test('a hit reveals nothing about the ship, a sinking reveals exactly this ship', () => {
    const session = rowsGame({ first: 0, turnRule: 'treffer' });
    for (const index of [0, 1, 2]) {
        const answer = ok(shoot(session, index));
        assert.equal(answer.result, 'treffer');
        assert.deepEqual([answer.kind, answer.name, answer.length], [null, null, null]);
        const view = session.publicView();
        assert.deepEqual([view.last.kind, view.last.name, view.last.length], [null, null, null]);
        assert.deepEqual(view.waters[1].sunkShips, []);
        assert.equal(view.waters[1].remaining, 4);
        assert.equal(view.fleets, null);
    }
    ok(shoot(session, 3));
    const view = session.publicView();
    assert.deepEqual(view.waters[1].cells.slice(0, 5), [3, 3, 3, 3, 0]);
    assert.deepEqual(view.waters[1].sunkShips,
        [{ slot: 0, length: 4, kind: 'kreuzer', name: 'Kreuzer', r: 0, c: 0, vertical: false }]);
    assert.deepEqual(view.waters[1].fleet.map(ship => ship.sunk), [true, false, false, false]);
    assert.equal(view.waters[1].remaining, 3);
    assert.deepEqual(view.log.map(entry => entry.result), ['treffer', 'treffer', 'treffer', 'versenkt']);
    assert.deepEqual(view.last, {
        n: 4, shooter: 0, owner: 1, index: 3, coord: 'D1', result: 'versenkt', kind: 'kreuzer', name: 'Kreuzer', length: 4
    });
});

test('end of the game, final statistics and disclosure', () => {
    const session = rowsGame({ first: 0 });
    const misses = [];
    for (let i = 0; i < 64; i++) if (!SHIP_CELLS.includes(i)) misses.push(i);
    SHIP_CELLS.forEach((target, n) => {
        ok(shoot(session, target));
        if (n < SHIP_CELLS.length - 1) ok(shoot(session, n === 0 ? 0 : misses[n]));
    });
    const view = session.publicView();
    assert.equal(view.phase, 'ende');
    assert.equal(view.winner, 0);
    assert.equal(view.turn, -1);
    assert.equal(view.round, 11);
    assert.deepEqual(view.stats, [
        { shots: 11, hits: 11, misses: 0, accuracy: 100, sunk: 4 },
        { shots: 10, hits: 1, misses: 9, accuracy: 10, sunk: 0 }
    ]);
    assert.equal(view.waters[1].remaining, 0);
    assert.equal(view.waters[0].remaining, 4);
    assert.equal(view.fleets.length, 2);
    assert.ok(view.fleets[1].every(ship => ship.sunk));
    assert.ok(view.fleets[0].every(ship => !ship.sunk));
    assert.deepEqual(view.fleets[0].map(ship => [ship.r, ship.c, ship.vertical]), ROWS);
    assert.deepEqual(Object.keys(view.fleets[0][0]), ['slot', 'length', 'kind', 'name', 'r', 'c', 'vertical', 'sunk']);
    const before = snapshot(session);
    refused(shoot(session, 63), 'phase');
    assert.equal(snapshot(session), before, 'no shots after the end');
    assert.equal(session.summary(), 'Anna gegen Ben, Anna gewinnt nach 21 Schüssen');
});

function compareWithModel(session, model, answer) {
    const view = session.publicView();
    const size = view.rules.size;
    const over = model.winner >= 0;
    assert.equal(view.phase, over ? 'ende' : 'gefecht');
    assert.equal(view.winner, model.winner);
    assert.equal(view.turn, over ? -1 : model.turn);
    assert.equal(view.round, model.round);
    assert.equal(view.log.length, model.shots.length);
    const shot = model.shots[model.shots.length - 1];
    assert.deepEqual(view.last, {
        n: model.shots.length,
        shooter: shot.shooter,
        owner: shot.owner,
        index: shot.index,
        coord: String.fromCharCode(65 + shot.index % size) + (1 + Math.floor(shot.index / size)),
        result: shot.result,
        kind: shot.ship && shot.ship.kind,
        name: shot.ship && shot.ship.name,
        length: shot.ship && shot.ship.length
    });
    assert.deepEqual(view.log[view.log.length - 1], view.last);
    assert.equal(answer.revision, view.revision);
    assert.equal(answer.turn, view.turn);
    assert.equal(answer.winner, view.winner);
    for (let owner = 0; owner < 2; owner++) {
        const water = view.waters[owner];
        const sunk = model.shots.filter(entry => entry.owner === owner && entry.ship).map(entry => entry.ship);
        assert.deepEqual(water.cells, model.cells(owner));
        assert.deepEqual(water.sunkShips, sunk);
        assert.equal(water.remaining, water.fleet.length - sunk.length);
        assert.deepEqual(water.fleet.map(ship => ship.sunk), water.fleet.map(ship => sunk.some(s => s.slot === ship.slot)));
        const own = model.shots.filter(entry => entry.shooter === owner);
        const hits = own.filter(entry => entry.result !== 'wasser').length;
        assert.deepEqual(view.stats[owner], {
            shots: own.length,
            hits,
            misses: own.length - hits,
            accuracy: own.length ? Math.floor((200 * hits + own.length) / (2 * own.length)) : 0,
            sunk: own.filter(entry => entry.result === 'versenkt').length
        });
    }
}

for (const rules of COMBINATIONS) {
    test(`full games against the model: ${rules.variant}, gap ${rules.gap}, ${rules.turnRule}`, () => {
        const random = prng(1000);
        for (let n = 0; n < 6; n++) {
            const session = battle(Object.assign({ first: n % 2 }, rules), 50 + n);
            const fleets = secretFleets(session);
            const model = playOut(session, random, n / 6, compareWithModel);
            const view = session.publicView();
            const strip = ship => ({ slot: ship.slot, length: ship.length, kind: ship.kind, name: ship.name, r: ship.r, c: ship.c, vertical: ship.vertical });
            assert.deepEqual(view.fleets.map(ships => ships.map(strip)), fleets);
            assert.ok(view.fleets[1 - model.winner].every(ship => ship.sunk));
            assert.equal(view.stats[model.winner].hits, EXPECTED[rules.variant].lengths.reduce((a, b) => a + b));
        }
    });
}

test('every field can be fired at exactly once', () => {
    // Both players shoot the whole grid; the ships of the target sink last.
    const session = rowsGame({ first: 0 });
    const order = [];
    for (let i = 0; i < 64; i++) if (!SHIP_CELLS.includes(i)) order.push(i);
    order.push(...SHIP_CELLS);
    let shots = 0;
    for (const index of order) {
        for (let player = 0; player < 2 && session.publicView().phase === 'gefecht'; player++) {
            ok(shoot(session, index));
            shots++;
        }
    }
    assert.equal(shots, 127);
    assert.equal(session.publicView().winner, 0);
    assert.equal(session.publicView().waters[1].cells.includes(0), false);
});

test('rematch swaps the starting player and keeps names and rules', () => {
    const random = prng(6);
    const session = battle({ variant: 'kompakt', turnRule: 'treffer', gap: false, names: ['Anna', 'Ben'], first: 1 }, 9);
    let starter = 1;
    let revision = 0;
    for (let n = 0; n < 4; n++) {
        const old = secretFleets(session);
        playOut(session, random, 0.8);
        assert.ok(session.publicView().revision > revision);
        revision = session.publicView().revision;
        ok(session.rematch());
        starter = 1 - starter;
        const view = session.publicView();
        assert.ok(view.revision > revision);
        assert.equal(view.phase, 'uebergabe');
        assert.equal(view.placing, 0);
        assert.equal(view.first, starter);
        assert.deepEqual(view.names, ['Anna', 'Ben']);
        assert.deepEqual([view.rules.variant, view.rules.turnRule, view.rules.gap], ['kompakt', 'treffer', false]);
        assert.deepEqual(view.log, []);
        assert.equal(view.fleets, null, 'the old disclosure is gone');
        assert.deepEqual(view.stats, [0, 1].map(() => ({ shots: 0, hits: 0, misses: 0, accuracy: 0, sunk: 0 })));
        refused(session.rematch(), 'phase');
        toBattle(session);
        assert.equal(session.publicView().turn, starter);
        assert.notDeepEqual(secretFleets(session), old);
    }
});

/** Overwrites every value inside returned data. */
function scramble(node) {
    for (const key of Object.keys(node)) {
        if (node[key] !== null && typeof node[key] === 'object') scramble(node[key]);
        else node[key] = 'x';
    }
    if (Array.isArray(node)) node.length = 0;
}

test('changing returned data never changes the battle', () => {
    const session = rowsGame({ first: 0, turnRule: 'treffer' });
    for (const index of SHIP_CELLS) {
        const answer = ok(shoot(session, index));
        const before = snapshot(session);
        scramble(answer);
        scramble(session.publicView());
        assert.equal(snapshot(session), before);
    }
    assert.equal(session.publicView().phase, 'ende');
});

test('summary texts for the hub', () => {
    const session = Rules.createSession(prng(1));
    assert.equal(session.summary(), 'Noch keine Partie');
    ok(session.newGame({ variant: 'kompakt', names: ['Anna', 'Ben'] }));
    const texts = [];
    toBattle(session, [ROWS, ROWS], current => texts.push(current.summary()));
    // progress first, then whose turn it is
    assert.deepEqual(Array.from(new Set(texts)), [
        'Aufstellung, Anna am Zug',
        'Displayreinigung, Anna am Zug',
        'Aufstellung, Ben am Zug',
        'Displayreinigung, Ben am Zug',
        'Bereit zum Gefecht, Anna am Zug',
        'Noch kein Schuss, Anna am Zug'
    ]);
    ok(shoot(session, 0));
    assert.equal(session.summary(), '1 Schuss, Ben am Zug');
    ok(shoot(session, 0));
    assert.equal(session.summary(), '2 Schüsse, Anna am Zug');
});
