import test from 'node:test';
import assert from 'node:assert/strict';
import { Rules, EXPECTED, prng, fleetFault, placing, ok, pointsOf } from './helpers.mjs';

const RANDOM_FLEETS = 2500; // per variant and distance rule

test('variants are complete, consistent and frozen', () => {
    assert.equal(Rules.SCHEMA, 1);
    assert.deepEqual(Array.from(Rules.PHASES),
        ['leer', 'uebergabe', 'aufstellung', 'reinigung', 'bereit', 'gefecht', 'ende']);
    assert.deepEqual(Object.keys(Rules.VARIANTS), ['kompakt', 'standard', 'gross']);
    assert.deepEqual(Object.values(Rules.VARIANTS).map(v => v.name), ['Kompakt', 'Standard', 'Gross']);
    const lengthOfKind = new Map();
    for (const id of Object.keys(EXPECTED)) {
        const variant = Rules.VARIANTS[id];
        assert.equal(variant.id, id);
        assert.equal(variant.size, EXPECTED[id].size);
        assert.deepEqual(Array.from(variant.fleet), EXPECTED[id].lengths);
        assert.ok(Object.isFrozen(variant) && Object.isFrozen(variant.fleet));

        const fleet = Rules.fleetOf(id);
        assert.deepEqual(fleet.map(ship => ship.length), EXPECTED[id].lengths);
        assert.deepEqual(fleet.map(ship => ship.slot), fleet.map((ship, i) => i));
        assert.equal(new Set(fleet.map(ship => ship.name)).size, fleet.length, 'distinct names');
        assert.equal(new Set(fleet.map(ship => ship.kind)).size, fleet.length, 'distinct kinds');
        for (const ship of fleet) {
            assert.match(ship.kind, /^[a-z]+$/);
            if (lengthOfKind.has(ship.kind)) assert.equal(ship.length, lengthOfKind.get(ship.kind));
            lengthOfKind.set(ship.kind, ship.length);
        }
        fleet[0].length = 99;
        assert.equal(Rules.fleetOf(id)[0].length, EXPECTED[id].lengths[0], 'fresh copies');
    }
    assert.ok(Object.isFrozen(Rules.VARIANTS));
    for (const bad of ['x', '', '__proto__', 'constructor', null, undefined, 3, {}, []]) {
        assert.deepEqual(Rules.fleetOf(bad), []);
    }
});

test('coord names all fields of every grid', () => {
    assert.equal(Rules.coord(0, 10), 'A1');
    assert.equal(Rules.coord(32, 10), 'C4');
    assert.equal(Rules.coord(99, 10), 'J10');
    assert.equal(Rules.coord(63, 8), 'H8');
    assert.equal(Rules.coord(143, 12), 'L12');
    for (const { size } of Object.values(EXPECTED)) {
        const seen = new Set();
        for (let i = 0; i < size * size; i++) seen.add(Rules.coord(i, size));
        assert.equal(seen.size, size * size);
    }
    for (const bad of [-1, 100, 1.5, NaN, '3', null, undefined]) assert.equal(Rules.coord(bad, 10), '');
    assert.equal(Rules.coord(1, 0), '');
    assert.equal(Rules.coord(1, 27), '');
});

test('cellsOf covers straight lines', () => {
    assert.deepEqual(Rules.cellsOf({ r: 2, c: 3, length: 4, vertical: false }, 10), [23, 24, 25, 26]);
    assert.deepEqual(Rules.cellsOf({ r: 2, c: 3, length: 4, vertical: true }, 10), [23, 33, 43, 53]);
    assert.deepEqual(Rules.cellsOf({ r: 7, c: 6, length: 2, vertical: false }, 8), [62, 63]);
});

function assertRandomFleet(session, id, gap) {
    const view = session.placementView();
    assert.equal(view.complete, true);
    assert.ok(view.ships.every(ship => ship.placed));
    assert.deepEqual(view.ships.map(ship => ship.length), EXPECTED[id].lengths);
    assert.equal(fleetFault(view.ships, EXPECTED[id].lengths, EXPECTED[id].size, gap), '');
    for (const ship of view.ships) {
        assert.deepEqual(Rules.cellsOf(ship, view.size), pointsOf(ship).map(([r, c]) => r * view.size + c));
    }
    return view.ships;
}

for (const id of Object.keys(EXPECTED)) {
    for (const gap of [true, false]) {
        test(`${RANDOM_FLEETS} random fleets, ${id}, gap ${gap}`, () => {
            const size = EXPECTED[id].size;
            const session = placing({ variant: id, gap }, 4711);
            const coverage = new Array(size * size).fill(0);
            let horizontal = 0;
            let touching = 0;
            for (let n = 0; n < RANDOM_FLEETS; n++) {
                ok(session.randomFleet());
                const ships = assertRandomFleet(session, id, gap);
                horizontal += ships.filter(ship => !ship.vertical).length;
                for (const ship of ships) for (const cell of Rules.cellsOf(ship, size)) coverage[cell]++;
                if (fleetFault(ships, EXPECTED[id].lengths, size, true) === 'distance') touching++;
            }
            const ships = RANDOM_FLEETS * EXPECTED[id].lengths.length;
            const cells = RANDOM_FLEETS * EXPECTED[id].lengths.reduce((a, b) => a + b);
            assert.ok(Math.abs(horizontal / ships - 0.5) < 0.03, 'both orientations equally often');
            assert.ok(coverage.every(count => count > 0), 'every field is used, corners included');
            const left = coverage.filter((count, i) => i % size < size / 2).reduce((a, b) => a + b);
            const top = coverage.filter((count, i) => i < size * size / 2).reduce((a, b) => a + b);
            assert.ok(Math.abs(left / cells - 0.5) < 0.03, 'left and right balanced');
            assert.ok(Math.abs(top / cells - 0.5) < 0.03, 'top and bottom balanced');
            if (gap) assert.equal(touching, 0);
            else assert.ok(touching > RANDOM_FLEETS / 10, 'touching ships do occur without the rule');
        });
    }
}

test('random fleets terminate with every hostile random source', () => {
    const constants = [0, 0.999999, 1 - Number.EPSILON / 2, 0.5, 1 / 3, NaN, 1, -1, 2, Infinity, undefined, null, '0.5'];
    for (let i = 1; i < 250; i++) constants.push(i / 250);
    const sources = constants.map(value => () => value);
    for (const cycle of [[0, 0.999999], [0.999999, 0], [0.5, 0], [0.25, 0.75], [0, 0.5, 0.999999], [0.49, 0.51]]) {
        let i = 0;
        sources.push(() => cycle[i++ % cycle.length]);
    }
    for (const id of Object.keys(EXPECTED)) {
        for (const gap of [true, false]) {
            for (const source of sources) {
                let draws = 0;
                const session = Rules.createSession(() => { draws++; return source(); });
                ok(session.newGame({ variant: id, gap, first: 0 }));
                ok(session.acceptHandover());
                for (let n = 0; n < 3; n++) {
                    ok(session.randomFleet());
                    assertRandomFleet(session, id, gap);
                }
                assert.ok(draws <= 60 * EXPECTED[id].lengths.length, `bounded effort, ${draws} draws`);
                ok(session.confirmFleet());
            }
        }
    }
});

test('randomFleet works without a given random source', () => {
    const session = Rules.createSession();
    ok(session.newGame({ variant: 'standard', first: -1 }));
    ok(session.acceptHandover());
    ok(session.randomFleet());
    assertRandomFleet(session, 'standard', true);
});

test('seeded sessions reproduce the same fleet', () => {
    const a = placing({ variant: 'gross' }, 99);
    const b = placing({ variant: 'gross' }, 99);
    ok(a.randomFleet());
    ok(b.randomFleet());
    assert.deepEqual(a.placementView(), b.placementView());
    assert.notEqual(prng(1)(), prng(2)());
});
