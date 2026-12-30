// Shared helpers for the rules tests. The geometry and the battle model below are
// written independently of the module, so both sides have to agree.

import assert from 'node:assert/strict';
import * as Rules from '../../modules/ch.paperhub.nordlot/rules/nordlot.mjs';

export { Rules };

export const MODULE_URL = new URL('../../modules/ch.paperhub.nordlot/rules/nordlot.mjs', import.meta.url);

export const EXPECTED = {
    kompakt: { size: 8, lengths: [4, 3, 2, 2] },
    standard: { size: 10, lengths: [5, 4, 3, 3, 2] },
    gross: { size: 12, lengths: [6, 5, 4, 4, 3, 3, 2] }
};

export const COMBINATIONS = [];
for (const variant of Object.keys(EXPECTED)) {
    for (const gap of [true, false]) {
        for (const turnRule of ['wechsel', 'treffer']) COMBINATIONS.push({ variant, gap, turnRule });
    }
}

/** Seeded generator (mulberry32), so every failure can be reproduced. */
export function prng(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function pick(random, list) {
    return list[Math.floor(random() * list.length)];
}

export function pointsOf(ship) {
    const points = [];
    for (let i = 0; i < ship.length; i++) {
        points.push(ship.vertical ? [ship.r + i, ship.c] : [ship.r, ship.c + i]);
    }
    return points;
}

/** '' for a valid complete or partial fleet, otherwise a description of the fault. */
export function fleetFault(ships, lengths, size, gap) {
    for (const ship of ships) {
        if (ship.length !== lengths[ship.slot]) return 'length';
        for (const [r, c] of pointsOf(ship)) {
            if (!(Number.isInteger(r) && Number.isInteger(c))) return 'integer';
            if (r < 0 || c < 0 || r >= size || c >= size) return 'bounds';
        }
    }
    if (new Set(ships.map(ship => ship.slot)).size !== ships.length) return 'slots';
    for (let a = 0; a < ships.length; a++) {
        for (let b = a + 1; b < ships.length; b++) {
            for (const [r1, c1] of pointsOf(ships[a])) {
                for (const [r2, c2] of pointsOf(ships[b])) {
                    const distance = Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));
                    if (distance === 0) return 'overlap';
                    if (gap && distance === 1) return 'distance';
                }
            }
        }
    }
    return '';
}

/** Independent battle model with known fleets (arrays of ships per player). */
export class Model {
    constructor({ fleets, size, turnRule, first }) {
        this.size = size;
        this.turnRule = turnRule;
        this.turn = first;
        this.winner = -1;
        this.first = first;
        this.round = 1;
        this.shots = [];
        this.targets = fleets.map(ships => ships.map(ship => ({
            ship, open: new Set(pointsOf(ship).map(([r, c]) => r * size + c))
        })));
        this.fired = [new Map(), new Map()]; // per owner: index -> result
    }

    shoot(index) {
        assert.equal(this.winner, -1);
        const shooter = this.turn;
        const owner = 1 - shooter;
        assert.ok(!this.fired[owner].has(index));
        const target = this.targets[owner].find(entry => entry.open.has(index));
        let result = 'wasser';
        if (target) {
            target.open.delete(index);
            result = target.open.size === 0 ? 'versenkt' : 'treffer';
        }
        this.fired[owner].set(index, result);
        this.shots.push({ shooter, owner, index, result, ship: result === 'versenkt' ? target.ship : null });
        if (this.targets[owner].every(entry => entry.open.size === 0)) this.winner = shooter;
        else if (!(this.turnRule === 'treffer' && target)) {
            this.turn = owner;
            if (owner === this.first) this.round += 1;
        }
        return result;
    }

    cells(owner) {
        const cells = new Array(this.size * this.size).fill(0);
        for (const [index, result] of this.fired[owner]) cells[index] = result === 'wasser' ? 1 : 2;
        for (const { ship, open } of this.targets[owner]) {
            if (open.size === 0) for (const [r, c] of pointsOf(ship)) cells[r * this.size + c] = 3;
        }
        return cells;
    }
}

export function ok(answer) {
    assert.equal(answer.ok, true, JSON.stringify(answer));
    assert.equal(answer.reason, '');
    assert.equal(answer.message, '');
    return answer;
}

export function refused(answer, reason) {
    assert.equal(answer.ok, false);
    assert.equal(answer.reason, reason);
    assert.equal(typeof answer.message, 'string');
    assert.ok(answer.message.length > 10, 'a refusal needs an explanation');
    assert.doesNotMatch(answer.message, /\d/, 'no positions in texts');
    return answer;
}

/** Both fleets as ship lists. Only serialize() may reveal this before the end. */
export function secretFleets(session) {
    const save = JSON.parse(session.serialize());
    const roster = Rules.fleetOf(save.rules.variant);
    return save.fleets.map(ships => ships
        .map((item, slot) => (item === null ? null : Object.assign({}, roster[slot],
            { r: item[0], c: item[1], vertical: item[2] === 1 })))
        .filter(ship => ship !== null));
}

export function started(options, seed) {
    const session = Rules.createSession(prng(seed === undefined ? 1 : seed));
    ok(session.newGame(options));
    return session;
}

export function placing(options, seed) {
    const session = started(options, seed);
    ok(session.acceptHandover());
    return session;
}

/** Places [[r, c, vertical], ...] by slot, or a random fleet without a layout. */
export function setFleet(session, layout) {
    if (!layout) {
        ok(session.randomFleet());
        return;
    }
    layout.forEach(([r, c, vertical], slot) => ok(session.placeShip(slot, r, c, vertical)));
}

export function layoutOf(ships) {
    return ships.map(ship => [ship.r, ship.c, ship.vertical]);
}

/** Drives a session from 'uebergabe' to 'gefecht'. onPhase sees every phase. */
export function toBattle(session, layouts, onPhase) {
    const report = onPhase || (() => {});
    for (let player = 0; player < 2; player++) {
        report(session);
        ok(session.acceptHandover());
        report(session);
        setFleet(session, layouts && layouts[player]);
        report(session);
        ok(session.confirmFleet());
        report(session);
        ok(session.finishCleaning());
    }
    report(session);
    ok(session.startBattle());
    report(session);
    return session;
}

export function battle(options, seed, layouts) {
    return toBattle(started(options, seed), layouts);
}

export function modelFor(session) {
    const view = session.publicView();
    return new Model({
        fleets: secretFleets(session),
        size: view.rules.size,
        turnRule: view.rules.turnRule,
        first: view.first
    });
}

/**
 * A target for the active player: usually an unknown cell, sometimes knowingly a
 * ship, so that games end in a varied but limited number of shots.
 */
export function chooseTarget(random, session, model, skill) {
    const view = session.publicView();
    const owner = 1 - view.turn;
    const unknown = [];
    view.waters[owner].cells.forEach((cell, index) => { if (cell === 0) unknown.push(index); });
    if (random() < skill) {
        const intact = unknown.filter(index => model.targets[owner].some(entry => entry.open.has(index)));
        return pick(random, intact);
    }
    return pick(random, unknown);
}

export function shoot(session, index) {
    return session.fire(index, session.publicView().revision);
}

/** Plays to the end; onShot(session, model, answer) runs after every shot. */
export function playOut(session, random, skill, onShot) {
    const model = modelFor(session);
    while (model.winner < 0) {
        const index = chooseTarget(random, session, model, skill);
        const answer = ok(shoot(session, index));
        assert.equal(answer.result, model.shoot(index));
        if (onShot) onShot(session, model, answer);
    }
    assert.equal(session.publicView().phase, 'ende');
    return model;
}

/** A session together with everything observable about it. */
export function snapshot(session) {
    return JSON.stringify([session.publicView(), session.placementView(), session.summary(), session.serialize()]);
}
