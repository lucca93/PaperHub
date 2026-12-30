import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Rules, EXPECTED, prng, pick, fleetFault, ok, refused, started, placing, setFleet, snapshot
} from './helpers.mjs';

const HOSTILE = [NaN, Infinity, -Infinity, -1, 1.5, '1', '', null, undefined, {}, [], [1], true, 1e9, -1e9, () => 1, Symbol('x')];

function shipAt(session, slot) {
    const ship = session.placementView().ships[slot];
    return ship.placed ? [ship.r, ship.c, ship.vertical] : null;
}

test('newGame: defaults, validation and names', () => {
    const session = Rules.createSession(prng(1));
    ok(session.newGame());
    let view = session.publicView();
    assert.deepEqual([view.rules.variant, view.rules.turnRule, view.rules.gap, view.first],
        ['standard', 'wechsel', true, 0]);
    assert.deepEqual(view.names, ['Person 1', 'Person 2']);
    assert.equal(view.phase, 'uebergabe');
    assert.equal(view.placing, 0);

    const before = snapshot(session);
    refused(session.newGame({ variant: 'riesig' }), 'variante');
    refused(session.newGame({ variant: '__proto__' }), 'variante');
    refused(session.newGame({ variant: null }), 'variante');
    refused(session.newGame({ turnRule: 'x' }), 'zugregel');
    refused(session.newGame({ gap: 1 }), 'abstandsregel');
    for (const first of [2, -2, 0.5, NaN, '0', null, true]) refused(session.newGame({ first }), 'startspieler');
    assert.equal(snapshot(session), before, 'a refused new game keeps the running one');

    const names = pair => {
        ok(session.newGame({ names: pair }));
        view = session.publicView();
        for (const name of view.names) {
            assert.ok(name.length >= 1 && name.length <= 14, name);
            assert.equal(name, name.trim());
        }
        assert.notEqual(view.names[0].toLowerCase(), view.names[1].toLowerCase());
        assertNamesSurvive(session);
        return view.names;
    };
    assert.deepEqual(names(['  Anna   Maria ', 'Ben\t\nLee']), ['Anna Maria', 'Ben Lee']);
    assert.deepEqual(names(['A\u0000n\u0007n\u200ba\u202e', '\u0085\ufeffBen']), ['Anna', 'Ben']);
    assert.deepEqual(names(['Jörg-Ülkü Äöü', 'Zoë']), ['Jörg-Ülkü Äöü', 'Zoë']);
    assert.deepEqual(names(['Jo\u0308rg', 'Ben']), ['J\u00f6rg', 'Ben'], 'composed umlauts');
    assert.deepEqual(names(['', '   ']), ['Person 1', 'Person 2']);
    assert.deepEqual(names([null, 7]), ['Person 1', 'Person 2']);
    assert.deepEqual(names(undefined), ['Person 1', 'Person 2']);
    assert.deepEqual(names(null), ['Person 1', 'Person 2']);
    assert.deepEqual(names(['Anna', 'anna']), ['Anna', 'anna 2']);
    assert.deepEqual(names(['person 2', '']), ['person 2', 'Person 2 2']);
    // older saves carry the former placeholders, they stay ordinary names
    assert.deepEqual(names(['Spieler 1', 'Spieler 2']), ['Spieler 1', 'Spieler 2']);
    assert.deepEqual(names(['ABCDEFGHIJKLMNOP', 'abcdefghijklmnxyz']), ['ABCDEFGHIJKLMN', 'abcdefghijkl 2']);
    assert.deepEqual(names(['ABCDEFGHIJKL 2', 'abcdefghijkl 2']), ['ABCDEFGHIJKL 2', 'abcdefghijkl 3']);
    assert.deepEqual(names(['ABCDEFGHIJKLM\u{1F6A2}', '\ud800x']), ['ABCDEFGHIJKLM', 'x'], 'no half characters');
    assert.deepEqual(names(['ABCDEFGHIJKLM NOP', 'B']), ['ABCDEFGHIJKLM', 'B']);
    assert.deepEqual(names(['Anna \u200b M', 'Ben']), ['Anna M', 'Ben'], 'spaces around a removed character');
});

/** A save is refused unless its names are clean, so cleaning must be stable. */
function assertNamesSurvive(session) {
    const copy = Rules.createSession();
    ok(copy.restore(session.serialize()));
    assert.deepEqual(copy.publicView().names, session.publicView().names);
}

test('every accepted pair of names can be saved and restored', () => {
    const random = prng(4711);
    const parts = [' ', ' ', '\t', '\n', '\u00a0', '\u2003', '\u2028', '\ufeff', '\u200b', '\u200d', '\u00ad', '\u202e', '\u0000', '\u0085',
        'a', 'A', 'o', 'u', '\u00e4', '\u00df', '\u0130', '\u0131', '\u0308', '\u0301', '\u0323', '\u2126', '\ufb01', '\u1100', '\u1161',
        '\u{1F6A2}', '\u{1D15E}', '\ud83d', '\udea2', '2', '-'];
    const name = () => {
        let text = '';
        for (let n = Math.floor(random() * 20); n > 0; n--) text += pick(random, parts);
        return text;
    };
    const session = Rules.createSession(prng(1));
    for (let n = 0; n < 6000; n++) {
        const first = name();
        const pair = [first, random() < 0.3 ? first.toUpperCase() : name()];
        ok(session.newGame({ variant: 'kompakt', names: pair }));
        const label = JSON.stringify(pair);
        for (const clean of session.publicView().names) {
            assert.ok(clean.length >= 1 && clean.length <= 14, label);
            assert.doesNotMatch(clean, /^\s|\s$|\s\s|[\u0000-\u001f\u007f-\u009f\u200b]/, label);
        }
        assertNamesSurvive(session);
    }
});

test('drawing lots reaches both players and is fair', () => {
    const session = Rules.createSession(prng(5));
    const count = [0, 0];
    for (let n = 0; n < 1000; n++) {
        ok(session.newGame({ first: -1 }));
        count[session.publicView().first]++;
    }
    assert.ok(count[0] > 430 && count[1] > 430, count.join());
    ok(session.newGame({ first: 1 }));
    assert.equal(session.publicView().first, 1);
    assert.equal(session.publicView().placing, 0, 'players always place in the order 0, 1');
});

test('phases accept only their own actions', () => {
    const actions = {
        acceptHandover: ['uebergabe'],
        checkShip: ['aufstellung'],
        placeShip: ['aufstellung'],
        rotateShip: ['aufstellung'],
        removeShip: ['aufstellung'],
        undo: ['aufstellung'],
        clearFleet: ['aufstellung'],
        randomFleet: ['aufstellung'],
        confirmFleet: ['aufstellung'],
        finishCleaning: ['reinigung'],
        startBattle: ['bereit'],
        fire: ['gefecht'],
        rematch: ['ende']
    };
    const order = [];
    const check = session => {
        const phase = session.publicView().phase;
        order.push(phase);
        for (const name of Object.keys(actions)) {
            if (actions[name].includes(phase)) continue;
            const before = snapshot(session);
            refused(session[name](0, 0, 0, false), 'phase');
            assert.equal(snapshot(session), before, name + ' in ' + phase);
        }
        assert.equal(session.placementView() === null, phase !== 'aufstellung');
    };
    const session = Rules.createSession(prng(3));
    check(session);
    ok(session.newGame({ variant: 'kompakt' }));
    for (let player = 0; player < 2; player++) {
        check(session);
        assert.equal(session.publicView().placing, player);
        ok(session.acceptHandover());
        check(session);
        assert.equal(session.placementView().player, player);
        ok(session.randomFleet());
        ok(session.confirmFleet());
        check(session);
        assert.equal(session.publicView().placing, player);
        ok(session.finishCleaning());
    }
    check(session);
    assert.equal(session.publicView().placing, -1);
    ok(session.startBattle());
    check(session);
    assert.deepEqual(order, ['leer', 'uebergabe', 'aufstellung', 'reinigung', 'uebergabe', 'aufstellung',
        'reinigung', 'bereit', 'gefecht']);
});

test('corners and borders', () => {
    for (const id of Object.keys(EXPECTED)) {
        const { size, lengths } = EXPECTED[id];
        const session = placing({ variant: id });
        const end = size - lengths[0];
        for (const [r, c, vertical] of [[0, 0, false], [0, 0, true], [0, end, false], [end, 0, true],
            [size - 1, 0, false], [0, size - 1, true], [size - 1, end, false], [end, size - 1, true]]) {
            const checked = ok(session.checkShip(0, r, c, vertical));
            assert.equal(checked.cells.length, lengths[0]);
            assert.deepEqual(checked.conflicts, []);
            ok(session.placeShip(0, r, c, vertical));
            assert.deepEqual(shipAt(session, 0), [r, c, vertical]);
        }
        const before = snapshot(session);
        for (const [r, c, vertical] of [[0, end + 1, false], [end + 1, 0, true], [0, -1, false], [-1, 0, true],
            [size, 0, false], [0, size, true], [-1, 0, false], [0, -1, true]]) {
            const checked = refused(session.placeShip(0, r, c, vertical), 'raster');
            assert.ok(checked.cells.length < lengths[0]);
            assert.ok(checked.cells.every(cell => cell >= 0 && cell < size * size));
        }
        assert.equal(snapshot(session), before);
    }
});

test('no wrapping around the right border', () => {
    const session = placing({ variant: 'standard', gap: true });
    const checked = refused(session.checkShip(0, 3, 7, false), 'raster');
    assert.deepEqual(checked.cells, [37, 38, 39], 'only cells inside the grid are reported');
    ok(session.placeShip(4, 0, 8, false));
    ok(session.checkShip(3, 1, 0, false));
    ok(session.checkShip(3, 0, 0, false));
});

test('overlap and distance errors name the responsible fields', () => {
    const session = placing({ variant: 'standard', gap: true });
    ok(session.placeShip(0, 4, 2, false)); // C5 to G5, cells 42 to 46
    let checked = refused(session.checkShip(1, 3, 4, true), 'ueberlappung');
    assert.deepEqual(checked.cells, [34, 44, 54, 64]);
    assert.deepEqual(checked.conflicts, [44]);
    checked = refused(session.checkShip(1, 5, 2, false), 'abstand');
    assert.deepEqual(checked.conflicts, [42, 43, 44, 45, 46]);
    checked = refused(session.checkShip(1, 5, 7, true), 'abstand');
    assert.deepEqual(checked.conflicts, [46], 'diagonal contact');
    checked = refused(session.checkShip(1, 0, 1, true), 'abstand');
    assert.deepEqual(checked.conflicts, [42], 'diagonal contact at the bow');
    ok(session.checkShip(1, 6, 2, false));
    ok(session.checkShip(1, 5, 8, true));
    ok(session.placeShip(0, 4, 3, false));
    assert.deepEqual(shipAt(session, 0), [4, 3, false], 'a ship never collides with itself');
});

test('without the distance rule ships may touch but not overlap', () => {
    const session = placing({ variant: 'standard', gap: false });
    ok(session.placeShip(0, 4, 2, false));
    ok(session.checkShip(1, 5, 2, false));
    ok(session.checkShip(1, 5, 7, true));
    ok(session.checkShip(1, 0, 2, true));
    refused(session.checkShip(1, 1, 2, true), 'ueberlappung');
    refused(session.checkShip(4, 4, 6, false), 'ueberlappung');
    ok(session.placeShip(1, 5, 2, false));
    ok(session.placeShip(2, 6, 2, false));
    ok(session.placeShip(3, 7, 2, false));
    ok(session.placeShip(4, 8, 2, false));
    ok(session.confirmFleet());
});

test('a rejected move keeps the old position', () => {
    const session = placing({ variant: 'kompakt' });
    ok(session.placeShip(0, 0, 0, false));
    ok(session.placeShip(1, 4, 4, true));
    const before = snapshot(session);
    refused(session.placeShip(1, 0, 2, true), 'ueberlappung');
    refused(session.placeShip(1, 1, 1, false), 'abstand');
    refused(session.placeShip(1, 6, 4, true), 'raster');
    assert.equal(snapshot(session), before);
    ok(session.placeShip(1, 3, 4, true));
    assert.deepEqual(shipAt(session, 1), [3, 4, true]);
});

test('hostile arguments never throw and never change anything', () => {
    const session = placing({ variant: 'kompakt' });
    ok(session.placeShip(0, 0, 0, false));
    ok(session.placeShip(1, 2, 0, false));
    const before = snapshot(session);
    for (const bad of HOSTILE) {
        for (const name of ['checkShip', 'placeShip', 'rotateShip', 'removeShip']) {
            refused(session[name](bad, 0, 0, false), 'slot');
        }
        refused(session.placeShip(2, bad, 5, false), 'raster');
        refused(session.placeShip(2, 5, bad, false), 'raster');
        assert.equal(session.acceptHandover(bad).ok, false);
        assert.equal(session.fire(bad, bad).ok, false);
        assert.equal(session.restore(bad).ok, false);
    }
    refused(session.placeShip(4, 0, 0, false), 'slot');
    assert.equal(snapshot(session), before);
    for (const bad of [null, 3, 'x', [], Symbol('x'), true]) ok(Rules.createSession(bad).newGame(bad));
});

test('rotation keeps the anchor where possible', () => {
    const session = placing({ variant: 'standard' });
    ok(session.placeShip(0, 3, 3, false));
    ok(session.rotateShip(0));
    assert.deepEqual(shipAt(session, 0), [3, 3, true]);
    ok(session.rotateShip(0));
    assert.deepEqual(shipAt(session, 0), [3, 3, false]);
});

test('rotation at the borders shifts by the minimum', () => {
    for (const id of Object.keys(EXPECTED)) {
        const { size, lengths } = EXPECTED[id];
        const end = size - lengths[0];
        const session = placing({ variant: id });
        ok(session.placeShip(0, size - 1, 1, false));
        ok(session.rotateShip(0));
        assert.deepEqual(shipAt(session, 0), [end, 1, true], 'bottom border');
        ok(session.placeShip(0, 1, size - 1, true));
        ok(session.rotateShip(0));
        assert.deepEqual(shipAt(session, 0), [1, end, false], 'right border');
        ok(session.placeShip(0, size - 1, end, false));
        ok(session.rotateShip(0));
        assert.deepEqual(shipAt(session, 0), [end, end, true], 'bottom right corner');
    }
});

test('rotation around neighbours is valid and minimal, or refused only without any space', () => {
    const random = prng(77);
    let shifted = 0;
    for (const id of Object.keys(EXPECTED)) {
        const { size, lengths } = EXPECTED[id];
        for (const gap of [true, false]) {
            const session = placing({ variant: id, gap }, 31);
            for (let n = 0; n < 60; n++) {
                ok(session.randomFleet());
                const slot = Math.floor(random() * lengths.length);
                const before = session.placementView().ships;
                const old = before[slot];
                const others = before.filter(ship => ship.slot !== slot);
                let nearest = Infinity;
                for (let r = 0; r < size; r++) {
                    for (let c = 0; c < size; c++) {
                        const turned = Object.assign({}, old, { r, c, vertical: !old.vertical });
                        if (fleetFault(others.concat([turned]), lengths, size, gap) === '') {
                            nearest = Math.min(nearest, Math.abs(r - old.r) + Math.abs(c - old.c));
                        }
                    }
                }
                const answer = session.rotateShip(slot);
                const after = session.placementView().ships;
                assert.equal(fleetFault(after, lengths, size, gap), '');
                assert.deepEqual(after.filter(ship => ship.slot !== slot), others);
                if (nearest === Infinity) {
                    assert.equal(answer.ok, false);
                    assert.deepEqual(after, before);
                } else {
                    ok(answer);
                    assert.equal(after[slot].vertical, !old.vertical);
                    assert.equal(Math.abs(after[slot].r - old.r) + Math.abs(after[slot].c - old.c), nearest);
                    if (nearest > 0) shifted++;
                    ok(session.undo());
                    assert.deepEqual(session.placementView().ships, before);
                }
            }
        }
    }
    assert.ok(shifted > 50, 'shifting has been exercised');
});

test('rotation without any space is refused and explained', () => {
    // The three small ships and their distance fields cross all eight columns in the
    // middle of the grid, so no column has four free fields left for the Kreuzer.
    const session = placing({ variant: 'kompakt' });
    setFleet(session, [[0, 0, false], [4, 0, false], [4, 4, false], [3, 7, true]]);
    const before = snapshot(session);
    const answer = refused(session.rotateShip(0), 'abstand');
    assert.match(answer.message, /Drehen/);
    assert.deepEqual(answer.conflicts, [32, 33]);
    assert.equal(snapshot(session), before);
    ok(session.removeShip(2));
    ok(session.rotateShip(0));
    assert.deepEqual(shipAt(session, 0), [0, 4, true], 'the freed column is the nearest one');
});

test('remove, clear, incomplete fleets and confirmation', () => {
    const session = placing({ variant: 'kompakt' });
    refused(session.confirmFleet(), 'unvollstaendig');
    refused(session.removeShip(0), 'slot');
    refused(session.rotateShip(0), 'slot');
    setFleet(session, [[0, 0, false], [2, 0, false], [4, 0, false]]);
    assert.equal(session.placementView().complete, false);
    refused(session.confirmFleet(), 'unvollstaendig');
    ok(session.placeShip(3, 6, 0, false));
    assert.equal(session.placementView().complete, true);
    ok(session.removeShip(1));
    assert.equal(shipAt(session, 1), null);
    assert.equal(session.placementView().complete, false);
    refused(session.confirmFleet(), 'unvollstaendig');
    ok(session.clearFleet());
    assert.ok(session.placementView().ships.every(ship => !ship.placed && ship.r === -1 && ship.c === -1));
    ok(session.undo());
    ok(session.undo());
    ok(session.confirmFleet());
    refused(session.undo(), 'phase');
    assert.equal(session.placementView(), null);
});

test('undo walks back through every kind of edit', () => {
    const session = placing({ variant: 'standard' }, 8);
    const fleetNow = () => JSON.stringify(session.placementView().ships);
    const states = [fleetNow()];
    const edit = answer => { ok(answer); states.push(fleetNow()); };
    refused(session.undo(), 'verlauf');
    assert.equal(session.placementView().canUndo, false);
    edit(session.placeShip(0, 0, 0, false));
    edit(session.placeShip(1, 2, 0, false));
    edit(session.placeShip(0, 9, 5, false));
    edit(session.rotateShip(0));
    edit(session.removeShip(1));
    edit(session.randomFleet());
    edit(session.randomFleet());
    edit(session.clearFleet());
    edit(session.placeShip(4, 5, 5, true));
    // Edits without effect are accepted but leave no useless undo step.
    const revision = session.publicView().revision;
    ok(session.placeShip(4, 5, 5, true));
    assert.equal(session.publicView().revision, revision);
    while (states.length > 1) {
        assert.equal(fleetNow(), states.pop());
        assert.equal(session.placementView().canUndo, true);
        ok(session.undo());
    }
    assert.equal(fleetNow(), states[0]);
    assert.equal(session.placementView().canUndo, false);
    const before = snapshot(session);
    refused(session.undo(), 'verlauf');
    assert.equal(snapshot(session), before);
    ok(session.clearFleet());
    assert.equal(snapshot(session), before, 'clearing an empty fleet changes nothing');
});

test('random edit sequences stay valid and can be undone completely', () => {
    const random = prng(2024);
    for (const id of Object.keys(EXPECTED)) {
        for (const gap of [true, false]) {
            const { size, lengths } = EXPECTED[id];
            const session = placing({ variant: id, gap }, 12);
            const states = [JSON.stringify(session.placementView().ships)];
            let revision = session.publicView().revision;
            for (let n = 0; n < 400; n++) {
                const slot = Math.floor(random() * lengths.length);
                const r = Math.floor(random() * (size + 2)) - 1;
                const c = Math.floor(random() * (size + 2)) - 1;
                const vertical = random() < 0.5;
                const name = pick(random, ['placeShip', 'placeShip', 'placeShip', 'rotateShip', 'removeShip', 'randomFleet', 'undo']);
                const probe = session.checkShip(slot, r, c, vertical);
                const before = session.placementView();
                const answer = session[name](slot, r, c, vertical);
                const after = session.placementView();
                if (name === 'placeShip') assert.deepEqual(answer, probe, 'checkShip predicts placeShip');
                const placed = after.ships.filter(ship => ship.placed);
                assert.equal(fleetFault(placed, lengths, size, gap), '');
                const expected = before.ships.filter(ship => ship.placed && ship.slot !== slot)
                    .concat([Object.assign({}, before.ships[slot], { r, c, vertical })]);
                if (name === 'placeShip') {
                    const fault = fleetFault(expected, lengths, size, gap);
                    const reason = { '': '', bounds: 'raster', overlap: 'ueberlappung', distance: 'abstand' }[fault];
                    // The model reports the first conflict, the module overlap before distance.
                    if (reason === 'abstand') assert.ok(['abstand', 'ueberlappung'].includes(answer.reason));
                    else assert.equal(answer.reason, reason);
                }
                const now = JSON.stringify(after.ships);
                if (name === 'undo') {
                    if (answer.ok) states.pop();
                    assert.equal(now, states[states.length - 1]);
                } else if (now !== states[states.length - 1]) {
                    assert.equal(answer.ok, true);
                    states.push(now);
                }
                if (now === JSON.stringify(before.ships)) assert.equal(after.revision, revision);
                else assert.ok(after.revision > revision);
                assert.equal(after.revision, session.publicView().revision);
                revision = after.revision;
            }
            while (states.length > 1) {
                assert.equal(JSON.stringify(session.placementView().ships), states.pop());
                ok(session.undo());
            }
            assert.equal(session.placementView().canUndo, false);
        }
    }
});

test('views are fresh data and cannot change the session', () => {
    const session = placing({ variant: 'kompakt' });
    ok(session.randomFleet());
    const before = snapshot(session);
    const placement = session.placementView();
    placement.ships[0].r = 77;
    placement.ships.length = 0;
    placement.complete = false;
    const view = session.publicView();
    view.names[0] = 'x';
    view.rules.fleet.length = 0;
    view.waters[0].cells.fill(3);
    view.waters[1].fleet[0].sunk = true;
    view.phase = 'ende';
    assert.equal(snapshot(session), before);
});

/** Moves ship 3 until an edit is refused; returns the number of accepted edits. */
function editUntilRefused(session) {
    let revision = session.publicView().revision;
    for (let n = 0; n < 50000; n++) {
        const answer = session.placeShip(3, n % 2, 0, false);
        if (!answer.ok) {
            refused(answer, 'limit');
            return n;
        }
        const next = session.publicView().revision;
        assert.ok(Number.isInteger(next) && next > revision);
        revision = next;
    }
    return assert.fail('the edits never end');
}

test('the revision rises with every accepted edit, and very many edits are refused in the end', () => {
    const session = placing({ variant: 'kompakt', gap: true });
    ok(session.placeShip(0, 7, 0, false));
    assert.ok(editUntilRefused(session) > 9000, 'nobody reaches the limit by hand');

    // Every kind of edit is refused, changes nothing and leaves the way out open.
    const before = snapshot(session);
    const names = ['checkShip', 'placeShip', 'rotateShip', 'removeShip', 'undo', 'clearFleet', 'randomFleet'];
    for (const name of names) refused(session[name](3, 5, 5, false), 'limit');
    refused(session.confirmFleet(), 'unvollstaendig');
    assert.equal(snapshot(session), before);

    // A pause (save and restore) keeps the ships and allows further edits.
    const revision = session.publicView().revision;
    const ships = session.placementView().ships;
    ok(session.restore(session.serialize()));
    assert.ok(session.publicView().revision > revision);
    ok(session.acceptHandover());
    assert.deepEqual(session.placementView().ships, ships);
    ok(session.randomFleet());
    ok(session.confirmFleet());
});

test('a complete fleet can still be confirmed when the edits are used up', () => {
    const session = placing({ variant: 'kompakt', gap: true });
    setFleet(session, [[3, 0, false], [5, 0, false], [7, 0, false], [0, 4, false]]);
    assert.ok(editUntilRefused(session) > 9000);
    const revision = session.publicView().revision;
    ok(session.confirmFleet());
    assert.ok(session.publicView().revision > revision);
    ok(session.finishCleaning());
    ok(session.acceptHandover());
    ok(session.randomFleet(), 'the second player has an own count');
});

test('restarting from any phase needs no cleanup', () => {
    const session = started({ variant: 'kompakt' });
    let revision = session.publicView().revision;
    for (let n = 0; n < 5; n++) {
        ok(session.acceptHandover());
        ok(session.randomFleet());
        if (n > 2) ok(session.confirmFleet());
        ok(session.newGame({ variant: pick(prng(n), Object.keys(EXPECTED)) }));
        assert.equal(session.publicView().phase, 'uebergabe');
        assert.ok(session.publicView().revision > revision);
        revision = session.publicView().revision;
        ok(session.acceptHandover());
        assert.ok(session.placementView().ships.every(ship => !ship.placed), 'nothing left over');
        assert.equal(session.placementView().canUndo, false);
        ok(session.newGame({}));
        revision = session.publicView().revision;
    }
});
