import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Rules, EXPECTED, COMBINATIONS, prng, pick, pointsOf, fleetFault, ok, started, battle, setFleet, layoutOf, secretFleets,
    chooseTarget, modelFor, shoot
} from './helpers.mjs';

/**
 * A random fleet that explains the same public water: no ship on a water field,
 * every open hit covered, sunk ships unchanged, no other ship completely hit.
 */
function alternativeFleet(random, water, size, gap) {
    const { cells, sunkShips, fleet } = water;
    const open = fleet.filter(ship => !ship.sunk);
    const hits = new Set();
    cells.forEach((cell, index) => { if (cell === 2) hits.add(index); });
    let budget = 400;

    function blockedBy(ships) {
        const blocked = new Set();
        const reach = gap ? 1 : 0;
        for (const ship of ships) {
            for (const [r, c] of pointsOf(ship)) {
                for (let y = r - reach; y <= r + reach; y++) {
                    for (let x = c - reach; x <= c + reach; x++) {
                        if (y >= 0 && x >= 0 && y < size && x < size) blocked.add(y * size + x);
                    }
                }
            }
        }
        return blocked;
    }

    function extend(position, ships) {
        const covered = new Set();
        for (const ship of ships) for (const [r, c] of pointsOf(ship)) covered.add(r * size + c);
        const missing = Array.from(hits).filter(index => !covered.has(index)).length;
        if (position === open.length) return missing === 0 ? ships : null;
        if (missing > open.slice(position).reduce((sum, ship) => sum + ship.length, 0)) return null;
        if (budget-- <= 0) return null;
        const blocked = blockedBy(ships);
        const candidates = [];
        for (const vertical of [false, true]) {
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    const ship = Object.assign({}, open[position], { r, c, vertical });
                    delete ship.sunk;
                    const points = pointsOf(ship);
                    if (points.some(([y, x]) => y >= size || x >= size)) continue;
                    const own = points.map(([y, x]) => y * size + x);
                    if (own.some(index => blocked.has(index) || cells[index] === 1 || cells[index] === 3)) continue;
                    const struck = own.filter(index => hits.has(index)).length;
                    if (struck === own.length) continue;
                    candidates.push({ ship, weight: random() + (random() < 0.7 ? struck : 0) });
                }
            }
        }
        candidates.sort((a, b) => b.weight - a.weight);
        for (const { ship } of candidates) {
            const complete = extend(position + 1, ships.concat([ship]));
            if (complete || budget <= 0) return complete;
        }
        return null;
    }

    const result = extend(0, sunkShips.slice());
    return result && result.sort((a, b) => a.slot - b.slot);
}

/** Everything that both players may see. */
function publicOutput(session) {
    return JSON.stringify(session.publicView()) + session.summary();
}

/** Places a layout with many additional edits, as an undecided player would. */
function placeWithDetours(session, layout, random) {
    const edits = Math.floor(random() * 40);
    for (let n = 0; n < edits; n++) {
        const slot = Math.floor(random() * layout.length);
        pick(random, [
            () => session.randomFleet(), () => session.rotateShip(slot), () => session.removeShip(slot),
            () => session.undo(), () => session.placeShip(slot, Math.floor(random() * 8), Math.floor(random() * 8), random() < 0.5)
        ])();
    }
    ok(session.clearFleet());
    setFleet(session, layout);
}

/** Plays a fixed list of shots; returns every public output on the way. */
function transcript(options, seed, layouts, shots, random) {
    const session = started(options, seed);
    const lines = [];
    const note = () => lines.push(publicOutput(session));
    for (let player = 0; player < 2; player++) {
        note();
        ok(session.acceptHandover());
        placeWithDetours(session, layouts[player], random);
        const view = session.publicView();
        view.revision = null; // the edits of the placing player, visible only to this player
        lines.push(JSON.stringify(view) + session.summary());
        ok(session.confirmFleet());
        note();
        ok(session.finishCleaning());
    }
    note();
    ok(session.startBattle());
    note();
    for (const index of shots) {
        const revision = session.publicView().revision;
        lines.push(JSON.stringify(session.fire(index, revision)));
        lines.push(JSON.stringify([session.fire(index, revision), session.fire(-1, session.publicView().revision),
            session.checkShip(0, 0, 0, false), session.placementView(), session.rematch()]));
        note();
    }
    return { session, lines };
}

test('different fleets with the same public history give the same output', context => {
    let pairs = 0;
    let withHits = 0;
    let withSunk = 0;
    for (let round = 0; round < 10; round++) {
        for (const rules of COMBINATIONS) {
            const seed = 1000 * round + COMBINATIONS.indexOf(rules);
            const random = prng(seed);
            const options = Object.assign({ names: ['Anna', 'Ben'], first: round % 2 }, rules);
            const first = battle(options, seed);
            const layouts = secretFleets(first).map(layoutOf);
            const model = modelFor(first);
            const length = Math.floor(random() * 60);
            for (let k = 0; k < length && first.publicView().phase === 'gefecht'; k++) {
                const index = chooseTarget(random, first, model, 0.25);
                ok(shoot(first, index));
                model.shoot(index);
            }
            const view = first.publicView();
            if (view.phase !== 'gefecht') continue;

            const others = view.waters.map(water => alternativeFleet(random, water, view.rules.size, view.rules.gap));
            if (others.includes(null)) continue;
            others.forEach(ships => assert.equal(
                fleetFault(ships, EXPECTED[rules.variant].lengths, view.rules.size, view.rules.gap), ''));
            const otherLayouts = others.map(layoutOf);
            if (JSON.stringify(otherLayouts) === JSON.stringify(layouts)) continue;

            const shots = view.log.map(entry => entry.index);
            const a = transcript(options, seed, layouts, shots, prng(seed + 1));
            const b = transcript(options, seed + 7, otherLayouts, shots, prng(seed + 2));
            assert.notDeepEqual(secretFleets(a.session), secretFleets(b.session));
            assert.deepEqual(a.lines, b.lines);
            assert.equal(publicOutput(a.session), publicOutput(first));

            // The same holds after both games have been saved and restored.
            const copies = [a, b].map(({ session }) => {
                const copy = Rules.createSession();
                ok(copy.restore(session.serialize()));
                return publicOutput(copy);
            });
            assert.equal(copies[0], copies[1]);
            pairs++;
            if (view.stats[0].hits + view.stats[1].hits > 0) withHits++;
            if (view.stats[0].sunk + view.stats[1].sunk > 0) withSunk++;
        }
    }
    context.diagnostic(`${pairs} pairs, ${withHits} with hits, ${withSunk} with sunk ships`);
    assert.ok(pairs >= 80, `${pairs} pairs`);
    assert.ok(withHits >= 60, `${withHits} pairs with hits`);
    assert.ok(withSunk >= 20, `${withSunk} pairs with sunk ships`);
});

test('no number of placement edits is visible after the confirmation', () => {
    const layout = [[0, 0, false], [2, 0, false], [4, 0, false], [6, 0, false]];
    /** Public outputs from the confirmation on; both players edit the given number of times. */
    const outputs = edits => {
        const session = started({ variant: 'kompakt', names: ['Anna', 'Ben'] });
        const lines = [];
        for (let player = 0; player < 2; player++) {
            lines.push(publicOutput(session));
            ok(session.acceptHandover());
            setFleet(session, layout);
            // An even number of moves leads back to the layout; refused moves change nothing.
            for (let n = 0; n < edits; n++) session.placeShip(3, n % 2 ? 6 : 7, 0, false);
            assert.deepEqual(layoutOf(session.placementView().ships), layout);
            ok(session.confirmFleet());
            lines.push(publicOutput(session));
            ok(session.finishCleaning());
        }
        lines.push(publicOutput(session));
        ok(session.startBattle());
        lines.push(publicOutput(session));
        return lines.concat(session.serialize());
    };
    const expected = outputs(0);
    for (const edits of [2, 9984, 9986, 9988, 9990, 9992, 10000, 40000]) {
        assert.deepEqual(outputs(edits), expected, `${edits} edits`);
    }
});

/** Calls everything callable except the save functions and new games. */
function probe(session) {
    const size = session.publicView().rules.size;
    const slots = session.publicView().rules.fleet.length;
    const results = [];
    const note = value => results.push(JSON.stringify(value === undefined ? 'undefined' : value));
    const attempt = action => {
        try {
            note(action());
        } catch (error) {
            assert.fail('methods never throw: ' + error.message);
        }
    };
    attempt(() => session.publicView());
    attempt(() => session.placementView());
    attempt(() => session.summary());
    for (let slot = -1; slot <= slots; slot++) {
        for (let r = -1; r <= size; r++) {
            for (let c = -1; c <= size; c++) {
                attempt(() => session.checkShip(slot, r, c, false));
                attempt(() => session.checkShip(slot, r, c, true));
            }
        }
    }
    for (const text of ['', '{}', '{"schema":1}', 'x']) attempt(() => session.restore(text));
    attempt(() => session.newGame({ variant: 'x' }));
    attempt(() => String(session));
    attempt(() => Object.keys(session));
    attempt(() => session);
    return results;
}

test('no method reveals a confirmed fleet before the end', () => {
    const random = prng(55);
    for (const rules of COMBINATIONS) {
        const { size } = EXPECTED[rules.variant];
        const water = {
            cells: new Array(size * size).fill(0), sunkShips: [],
            fleet: Rules.fleetOf(rules.variant).map(ship => Object.assign(ship, { sunk: false }))
        };
        const layouts = [0, 1, 2].map(() => layoutOf(alternativeFleet(random, water, size, rules.gap)));
        // Same second fleet, different first fleet; identical random numbers.
        const sessions = [0, 1].map(n => {
            const session = started(rules, 3);
            ok(session.acceptHandover());
            setFleet(session, layouts[n]);
            ok(session.confirmFleet());
            return session;
        });
        const compare = phase => {
            const [a, b] = sessions.map(session => {
                assert.equal(session.publicView().phase, phase);
                if (phase !== 'aufstellung') assert.equal(session.placementView(), null);
                return probe(session);
            });
            assert.deepEqual(a, b, phase);
        };
        const both = name => sessions.forEach(session => ok(session[name]()));
        compare('reinigung');
        both('finishCleaning');
        compare('uebergabe');
        both('acceptHandover');
        compare('aufstellung');
        both('randomFleet');
        compare('aufstellung');
        for (let slot = 0; slot < layouts[2].length; slot++) {
            assert.deepEqual(sessions[0].rotateShip(slot), sessions[1].rotateShip(slot));
        }
        both('clearFleet');
        sessions.forEach(session => setFleet(session, layouts[2]));
        compare('aufstellung');
        for (const session of sessions) {
            const view = session.placementView();
            assert.equal(view.player, 1);
            assert.deepEqual(layoutOf(view.ships), layouts[2], 'only the own fleet is visible');
        }
        both('confirmFleet');
        compare('reinigung');
        both('finishCleaning');
        compare('bereit');
        both('startBattle');
        compare('gefecht');
    }
});

test('undo never leads into the fleet of the first player', () => {
    const session = started({ variant: 'kompakt' });
    ok(session.acceptHandover());
    ok(session.randomFleet());
    ok(session.randomFleet());
    ok(session.confirmFleet());
    ok(session.finishCleaning());
    ok(session.acceptHandover());
    assert.equal(session.placementView().canUndo, false);
    assert.equal(session.undo().ok, false);
    assert.ok(session.placementView().ships.every(ship => !ship.placed));
});

test('the session object itself contains no data', () => {
    const session = battle({ variant: 'standard' }, 3);
    assert.equal(JSON.stringify(session), '{}');
    assert.equal(String(session), '[object Object]');
    assert.ok(Object.isFrozen(session));
    assert.equal(Object.getPrototypeOf(session), Object.prototype);
    assert.deepEqual(Object.getOwnPropertySymbols(session), []);
    for (const name of Object.getOwnPropertyNames(session)) {
        const descriptor = Object.getOwnPropertyDescriptor(session, name);
        assert.equal(typeof descriptor.value, 'function', name);
        const known = ['length', 'name', 'prototype'];
        assert.deepEqual(Object.getOwnPropertyNames(descriptor.value).filter(key => !known.includes(key)), []);
    }
    assert.throws(() => { session.fire = null; }, TypeError);
});

test('fleets appear in the public view only after the end', () => {
    const session = battle({ variant: 'kompakt', turnRule: 'treffer', first: 0 }, 12);
    const model = modelFor(session);
    while (session.publicView().phase === 'gefecht') {
        const view = session.publicView();
        assert.equal(view.fleets, null);
        // Positions appear for sunk ships only.
        const text = JSON.stringify(view);
        assert.equal((text.match(/"vertical"/g) || []).length, view.stats[0].sunk + view.stats[1].sunk);
        const index = chooseTarget(prng(view.revision), session, model, 0.7);
        ok(shoot(session, index));
        model.shoot(index);
    }
    assert.equal(session.publicView().fleets.length, 2);
});
