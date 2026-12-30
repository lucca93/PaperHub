import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Rules, EXPECTED, COMBINATIONS, Model, prng, pick, fleetFault, ok, refused, started, battle, toBattle,
    shoot, playOut, secretFleets, snapshot
} from './helpers.mjs';

const ROWS = [[0, 0, false], [2, 0, false], [4, 0, false], [6, 0, false]];

function restored(text) {
    const session = Rules.createSession(prng(1));
    ok(session.restore(text));
    return session;
}

/** Restores into a fresh session and compares everything that must survive. */
function assertRoundTrip(session) {
    const text = session.serialize();
    const copy = restored(text);
    const before = session.publicView();
    const after = copy.publicView();
    assert.equal(copy.placementView(), null);
    if (before.phase === 'aufstellung') {
        assert.equal(after.phase, 'uebergabe');
        assert.equal(after.placing, before.placing, 'the same person continues');
        before.phase = after.phase;
        before.revision = after.revision;
        assert.deepEqual(after, before);
        const ships = session.placementView().ships;
        ok(copy.acceptHandover());
        assert.deepEqual(copy.placementView().ships, ships, 'placed ships are kept');
        assert.equal(copy.placementView().canUndo, false);
    } else {
        assert.deepEqual(after, before);
        assert.equal(copy.serialize(), text);
    }
    assert.equal(copy.summary(), session.summary());
}

test('save and restore in every phase', () => {
    const seen = new Set();
    const check = session => {
        seen.add(session.publicView().phase);
        assertRoundTrip(session);
    };
    check(Rules.createSession());
    for (const rules of COMBINATIONS) {
        const session = started(Object.assign({ names: ['Zoë', 'Jürg'], first: 1 }, rules), 21);
        toBattle(session, null, check);
        playOut(session, prng(2), 0.9);
        check(session);
        ok(session.rematch());
        check(session);
        ok(session.acceptHandover());
        ok(session.placeShip(1, 0, 0, false)); // incomplete fleet
        check(session);
    }
    assert.deepEqual(Array.from(seen).sort(), Array.from(Rules.PHASES).sort());
});

test('save and restore after every shot of full games', () => {
    for (const rules of COMBINATIONS) {
        const session = battle(Object.assign({ first: -1 }, rules), 300);
        // follower lives only from save files and replays the same game.
        let follower = restored(session.serialize());
        playOut(session, prng(8), 0.35, (current, model, answer) => {
            assertRoundTrip(current);
            const shot = shoot(follower, answer.index);
            assert.deepEqual(shot, answer);
            assert.deepEqual(follower.publicView(), current.publicView());
            follower = restored(follower.serialize());
        });
        assert.equal(follower.publicView().phase, 'ende');
        assert.deepEqual(follower.publicView().fleets, session.publicView().fleets);
    }
});

test('an interrupted placement returns to the same person with hidden ships', () => {
    const session = started({ variant: 'kompakt', names: ['Anna', 'Ben'] });
    ok(session.acceptHandover());
    ok(session.placeShip(0, 0, 0, false));
    ok(session.placeShip(1, 2, 0, false));
    const copy = restored(session.serialize());
    assert.equal(copy.publicView().phase, 'uebergabe');
    assert.equal(copy.publicView().placing, 0);
    assert.equal(copy.placementView(), null);
    assert.equal(copy.summary(), 'Aufstellung, Anna am Zug');
    refused(copy.checkShip(0, 0, 0, false), 'phase');
    ok(copy.acceptHandover());
    assert.deepEqual(copy.placementView().ships.map(ship => ship.placed), [true, true, false, false]);
    refused(copy.undo(), 'verlauf');
    ok(copy.placeShip(2, 4, 0, false));
    ok(copy.placeShip(3, 6, 0, false));
    ok(copy.confirmFleet());
});

test('restoring into a used session keeps the revision rising', () => {
    const session = battle({ variant: 'kompakt', first: 0 }, 1, [ROWS, ROWS]);
    ok(shoot(session, 63));
    const text = session.serialize();
    const stale = session.publicView().revision;
    ok(session.restore(text));
    assert.ok(session.publicView().revision > stale);
    refused(session.fire(1, stale), 'veraltet');
    let last = session.publicView().revision;
    const saves = [text, session.serialize(), Rules.createSession().serialize(), started({}).serialize()];
    const random = prng(4);
    for (let n = 0; n < 200; n++) {
        ok(session.restore(pick(random, saves)));
        const revision = session.publicView().revision;
        if (session.publicView().phase !== 'leer') assert.ok(revision > last);
        else assert.ok(revision >= last);
        last = revision;
    }
});

test('restoring into a used session leaves nothing of the previous game', () => {
    const wanted = { variant: 'kompakt', names: ['Anna', 'Ben'], first: 1 };
    const saves = [Rules.createSession().serialize()];
    const source = toBattle(started(wanted, 3), null, current => saves.push(current.serialize()));
    playOut(source, prng(3), 0.9, (current, model) => {
        if (model.shots.length === 5 || model.winner >= 0) saves.push(current.serialize());
    });
    assert.deepEqual(Array.from(new Set(saves.map(text => JSON.parse(text).phase))).sort(), Array.from(Rules.PHASES).sort());

    // Sessions with another game that is being placed, running or finished.
    const used = {
        aufstellung: () => {
            const session = started({ variant: 'gross', first: 0 }, 9);
            ok(session.acceptHandover());
            ok(session.randomFleet());
            ok(session.randomFleet());
            return session;
        },
        gefecht: () => {
            const session = battle({ variant: 'gross', first: 0 }, 9);
            for (const index of [0, 1, 2, 3]) ok(shoot(session, index));
            return session;
        },
        ende: () => {
            const session = battle({ variant: 'gross', first: 0 }, 9);
            playOut(session, prng(9), 0.9);
            return session;
        }
    };
    const withoutCounter = (session, view) => JSON.stringify(Object.assign(view, { revision: 0 }))
        + session.summary() + JSON.stringify(Object.assign(JSON.parse(session.serialize()), { serial: 0 }));
    for (const phase of Object.keys(used)) {
        for (const text of saves) {
            const session = used[phase]();
            assert.equal(session.publicView().phase, phase);
            const fresh = restored(text);
            ok(session.restore(text));
            assert.equal(session.placementView(), null);
            assert.equal(withoutCounter(session, session.publicView()), withoutCounter(fresh, fresh.publicView()), phase);
            if (fresh.publicView().phase !== 'uebergabe') continue;
            for (const each of [session, fresh]) ok(each.acceptHandover());
            assert.equal(session.placementView().canUndo, false);
            assert.deepEqual(session.placementView().ships, fresh.placementView().ships);
        }
    }
});

test('the revision stays a 32 bit integer; at the limit the count restarts but still changes', () => {
    const limit = 71581; // also in judge(): higher serials are refused
    const session = Rules.createSession(prng(6));
    ok(session.restore(JSON.stringify({ schema: 1, serial: limit - 1, phase: 'leer' })));
    ok(session.newGame({ variant: 'kompakt' }));
    ok(session.newGame({ variant: 'kompakt' }));
    assert.equal(session.publicView().revision, session.publicView().revision | 0);
    toBattle(session);
    const stale = session.publicView().revision;
    playOut(session, prng(6), 0.5, assertRoundTrip);
    const highest = session.publicView().revision;
    assert.ok(highest > stale);
    assert.equal(highest, highest | 0, 'as used by int properties in QML');
    assert.equal(JSON.parse(session.serialize()).serial, limit);

    ok(session.rematch());
    assert.ok(session.publicView().revision < stale, 'the documented exception');
    toBattle(session);
    refused(session.fire(0, stale), 'veraltet');
    refused(session.fire(0, highest), 'veraltet');
    let last = session.publicView().revision;
    playOut(session, prng(7), 0.5, (current, model, answer) => {
        assert.ok(answer.revision > last);
        last = answer.revision;
    });
    ok(session.rematch());
    assert.ok(session.publicView().revision > last, 'rising again');
});

test('a refused restore names the reason and keeps the session, including undo', () => {
    const session = started({ variant: 'kompakt' });
    ok(session.acceptHandover());
    ok(session.placeShip(0, 0, 0, false));
    ok(session.placeShip(0, 3, 0, false));
    const before = snapshot(session);
    const good = JSON.parse(session.serialize());
    const variant = change => {
        const copy = JSON.parse(JSON.stringify(good));
        change(copy);
        return JSON.stringify(copy);
    };
    for (const text of ['', '{', 'x', '{"schema":1', 'undefined', '{"schema":1,}', undefined, null, 5, {}, good]) {
        refused(session.restore(text), 'json');
    }
    refused(session.restore('['.repeat(16000)), 'json');
    // The length of a text does not hide what is wrong with it.
    const long = 'x'.repeat(100000);
    for (const text of [' '.repeat(100000), '{' + ' '.repeat(100000), long, '['.repeat(100000)]) refused(session.restore(text), 'json');
    refused(session.restore(variant(s => { s.schema = 2; s.blob = long; })), 'schema');
    refused(session.restore(variant(s => { delete s.schema; s.blob = long; })), 'schema');
    refused(session.restore(variant(s => { s.blob = long; })), 'inhalt');
    refused(session.restore(JSON.stringify([long])), 'inhalt');
    refused(session.restore(variant(() => {}) + ' '.repeat(100000)), 'inhalt');
    for (const schema of [0, 2, '1', null, [1], true]) refused(session.restore(variant(s => { s.schema = schema; })), 'schema');
    refused(session.restore(variant(s => { delete s.schema; })), 'schema');
    refused(session.restore('{}'), 'schema');
    for (const text of ['[]', 'null', '1', '"x"', 'true', '{"schema":1}', '{"schema":1,"phase":"leer"}',
        '{"schema":1,"serial":0,"phase":"leer","names":[]}']) {
        refused(session.restore(text), 'inhalt');
    }
    assert.equal(snapshot(session), before);
    ok(session.undo());
    assert.deepEqual(session.placementView().ships[0].r, 0, 'the undo history has survived');
});

/** Changes a saved battle and expects the given verdict. */
function verdict(text, change, reason) {
    const raw = JSON.parse(text);
    change(raw);
    const session = Rules.createSession(prng(1));
    const answer = session.restore(JSON.stringify(raw));
    if (reason === '') ok(answer);
    else {
        refused(answer, reason);
        assert.equal(session.publicView().phase, 'leer');
    }
}

test('impossible situations are refused', () => {
    const session = battle({ variant: 'kompakt', names: ['Anna', 'Ben'], first: 0 }, 1, [ROWS, ROWS]);
    [63, 63, 0, 0, 62].forEach(index => ok(shoot(session, index)));
    const text = session.serialize();
    const bad = change => verdict(text, change, 'inhalt');
    verdict(text, () => {}, '');
    verdict(text, s => { s.shots.pop(); }, '');
    // rules and names
    bad(s => { s.rules.variant = 'standard'; });
    bad(s => { s.rules.variant = 'toString'; });
    bad(s => { s.rules.turnRule = 'treffer'; });
    bad(s => { s.rules.turnRule = 'x'; });
    bad(s => { s.rules.gap = 1; });
    bad(s => { s.rules.extra = 1; });
    bad(s => { s.names = ['Anna', 'anna']; });
    bad(s => { s.names = [' Anna', 'Ben']; });
    bad(s => { s.names = ['Anna', 'B\u0001en']; });
    bad(s => { s.names = ['Anna', '']; });
    bad(s => { s.names = ['Anna', 'Benjamin Blümchen']; });
    bad(s => { s.names = ['Anna']; });
    bad(s => { s.names = ['Anna', 7]; });
    bad(s => { s.first = 1; });
    bad(s => { s.first = -1; });
    bad(s => { s.serial = -1; });
    bad(s => { s.serial = 1.5; });
    bad(s => { s.serial = 1e9; });
    // phase against flags, fleets and shots
    for (const phase of ['leer', 'uebergabe', 'aufstellung', 'reinigung', 'bereit', 'ende', 'x', 5, null]) {
        bad(s => { s.phase = phase; });
    }
    bad(s => { s.placing = 0; });
    bad(s => { s.confirmed = [true, false]; });
    bad(s => { s.confirmed = [1, 1]; });
    bad(s => { s.confirmed = [true, true, true]; });
    // fleets
    bad(s => { s.fleets[0][0] = null; });
    bad(s => { s.fleets[0].pop(); });
    bad(s => { s.fleets[0].push([7, 6, 0]); });
    bad(s => { s.fleets.pop(); });
    bad(s => { s.fleets[0][1] = [0, 4, 0]; });  // distance
    bad(s => { s.fleets[0][1] = [0, 2, 0]; });  // overlap
    bad(s => { s.fleets[0][1] = [1, 4, 0]; });  // diagonal contact
    bad(s => { s.fleets[0][1] = [2, 6, 0]; });  // outside
    bad(s => { s.fleets[0][1] = [-1, 0, 1]; });
    bad(s => { s.fleets[0][1] = [2.5, 0, 0]; });
    bad(s => { s.fleets[0][1] = ['2', 0, 0]; });
    bad(s => { s.fleets[0][1] = [2, 0, 2]; });
    bad(s => { s.fleets[0][1] = [2, 0, true]; });
    bad(s => { s.fleets[0][1] = [2, 0]; });
    bad(s => { s.fleets[0][1] = { r: 2, c: 0 }; });
    // shots
    bad(s => { s.shots.push([0, 5]); });        // not Anna's turn
    bad(s => { s.shots.push([1, 63]); });       // repeated
    bad(s => { s.shots.push([1, 64]); });
    bad(s => { s.shots.push([1, -1]); });
    bad(s => { s.shots.push([1, 1.5]); });
    bad(s => { s.shots.push([1, '5']); });
    bad(s => { s.shots.push([1]); });
    bad(s => { s.shots.push(5); });
    bad(s => { s.shots.push(s.shots.shift()); }); // Ben would have started
    bad(s => { s.shots = {}; });
    bad(s => { s.shots = null; });
    // additional or missing content
    bad(s => { s.winner = 0; });
    for (const key of ['serial', 'rules', 'names', 'first', 'phase', 'placing', 'confirmed', 'fleets', 'shots']) {
        bad(s => { delete s[key]; });
    }
    verdict(text, s => { s.shots.push([1, 5]); }, '');
    verdict(text, s => { s.fleets[0][1] = [2, 1, 0]; }, '');
});

test('a finished game accepts no further shots and cannot be declared running', () => {
    const session = battle({ variant: 'kompakt', first: 0, turnRule: 'treffer' }, 1, [ROWS, ROWS]);
    [0, 1, 2, 3, 16, 17, 18, 32, 33, 48, 49].forEach(index => ok(shoot(session, index)));
    const text = session.serialize();
    verdict(text, () => {}, '');
    verdict(text, s => { s.shots.push([0, 63]); }, 'inhalt');
    verdict(text, s => { s.shots.push([1, 63]); }, 'inhalt');
    verdict(text, s => { s.phase = 'gefecht'; }, 'inhalt');
    verdict(text, s => { s.shots.pop(); }, 'inhalt');
    verdict(text, s => { s.shots.pop(); s.phase = 'gefecht'; }, '');
});

test('the second fleet cannot exist before its turn', () => {
    const session = started({ variant: 'kompakt' });
    ok(session.acceptHandover());
    ROWS.forEach(([r, c, v], slot) => ok(session.placeShip(slot, r, c, v)));
    const text = session.serialize();
    verdict(text, s => { s.fleets[1][0] = [0, 0, 0]; }, 'inhalt');
    verdict(text, s => { s.placing = 1; }, 'inhalt');
    verdict(text, s => { s.placing = 1; s.confirmed = [true, false]; }, '');
    verdict(text, s => { s.fleets[0][0] = null; s.placing = 1; s.confirmed = [true, false]; }, 'inhalt');
    verdict(text, s => { s.phase = 'reinigung'; }, 'inhalt');
    verdict(text, s => { s.phase = 'reinigung'; s.confirmed = [true, false]; }, '');
    verdict(text, s => { s.shots = [[0, 0]]; }, 'inhalt');
});

// --- fuzzing ---------------------------------------------------------------

/** Independent judgement of a save text: '', 'json', 'schema' or 'inhalt'. */
function judge(text) {
    let raw;
    try {
        raw = JSON.parse(text);
    } catch (error) {
        return 'json';
    }
    const integer = (value, min, max) => typeof value === 'number' && value % 1 === 0 && value >= min && value <= max;
    const keysOf = value => (value !== null && typeof value === 'object' && !Array.isArray(value)
        ? Object.keys(value).sort().join() : 'none');
    if (keysOf(raw) === 'none') return 'inhalt';
    if (raw.schema !== 1) return 'schema';
    if (!integer(raw.serial, 0, 71581)) return 'inhalt';
    if (raw.phase === 'leer') return keysOf(raw) === 'phase,schema,serial' ? '' : 'inhalt';
    if (keysOf(raw) !== 'confirmed,first,fleets,names,phase,placing,rules,schema,serial,shots') return 'inhalt';
    if (keysOf(raw.rules) !== 'gap,turnRule,variant') return 'inhalt';
    const { variant, turnRule, gap } = raw.rules;
    if (typeof variant !== 'string' || !Object.keys(EXPECTED).includes(variant)) return 'inhalt';
    if (turnRule !== 'wechsel' && turnRule !== 'treffer') return 'inhalt';
    if (gap !== true && gap !== false) return 'inhalt';
    const list = (value, length) => Array.isArray(value) && (length === undefined || value.length === length);
    if (!list(raw.names, 2)) return 'inhalt';
    for (const name of raw.names) {
        if (typeof name !== 'string' || name.length < 1 || name.length > 14) return 'inhalt';
        if (/^\s|\s$|\s\s|[\t\n\r]|[\u0000-\u001f\u007f-\u009f]/.test(name)) return 'inhalt';
    }
    if (raw.names[0].toLowerCase() === raw.names[1].toLowerCase()) return 'inhalt';
    if (!integer(raw.first, 0, 1)) return 'inhalt';
    if (!list(raw.confirmed, 2) || !list(raw.fleets, 2) || !list(raw.shots)) return 'inhalt';

    // How many ships each fleet must have ('any' while its owner is placing).
    const { size, lengths } = EXPECTED[variant];
    const all = lengths.length;
    const table = {
        'uebergabe0': [[false, false], ['any', 0]],
        'uebergabe1': [[true, false], [all, 'any']],
        'aufstellung0': [[false, false], ['any', 0]],
        'aufstellung1': [[true, false], [all, 'any']],
        'reinigung0': [[true, false], [all, 0]],
        'reinigung1': [[true, true], [all, all]],
        'bereit-1': [[true, true], [all, all]],
        'gefecht-1': [[true, true], [all, all]],
        'ende-1': [[true, true], [all, all]]
    };
    if (typeof raw.phase !== 'string' || typeof raw.placing !== 'number') return 'inhalt';
    const expected = table[raw.phase + raw.placing];
    if (!expected || JSON.stringify(raw.confirmed) !== JSON.stringify(expected[0])) return 'inhalt';
    const fleets = [];
    for (let player = 0; player < 2; player++) {
        const items = raw.fleets[player];
        if (!list(items, all)) return 'inhalt';
        const ships = [];
        for (let slot = 0; slot < all; slot++) {
            if (items[slot] === null) continue;
            if (!list(items[slot], 3) || !items[slot].every(value => integer(value, 0, size - 1))) return 'inhalt';
            if (items[slot][2] > 1) return 'inhalt';
            ships.push({ slot, length: lengths[slot], r: items[slot][0], c: items[slot][1], vertical: items[slot][2] === 1 });
        }
        if (expected[1][player] !== 'any' && ships.length !== expected[1][player]) return 'inhalt';
        if (fleetFault(ships, lengths, size, gap) !== '') return 'inhalt';
        fleets.push(ships);
    }
    if (raw.phase !== 'gefecht' && raw.phase !== 'ende') return raw.shots.length === 0 ? '' : 'inhalt';
    const model = new Model({ fleets, size, turnRule, first: raw.first });
    for (const shot of raw.shots) {
        if (model.winner >= 0 || !list(shot, 2) || shot[0] !== model.turn) return 'inhalt';
        if (!integer(shot[1], 0, size * size - 1) || model.fired[1 - model.turn].has(shot[1])) return 'inhalt';
        model.shoot(shot[1]);
    }
    return (model.winner >= 0) === (raw.phase === 'ende') ? '' : 'inhalt';
}

function sampleSaves() {
    const saves = [Rules.createSession().serialize()];
    COMBINATIONS.forEach((rules, n) => {
        const session = started(Object.assign({ names: ['Anna', 'Ben'], first: n % 2 }, rules), 70 + n);
        toBattle(session, null, current => saves.push(current.serialize()));
        const random = prng(n);
        const stopAt = [3, 9, 20, 45];
        playOut(session, random, 0.6, (current, model) => {
            if (stopAt.includes(model.shots.length)) saves.push(current.serialize());
        });
        saves.push(session.serialize());
    });
    return saves;
}

const VALUES = [null, true, false, 0, 1, 2, -1, 3, 7, 8, 9, 11, 63, 64, 99, 143, 144, 0.5, 1e21, '', '0', 'x', 'Anna', 'Ben',
    'ben', ' Ben', 'kompakt', 'standard', 'gross', 'wechsel', 'treffer', 'leer', 'uebergabe', 'aufstellung', 'reinigung',
    'bereit', 'gefecht', 'ende', '__proto__', [], {}, [0, 0], [0, 0, 0], [1, 5], [0, 5], [true, true], [true, false], [null]];

function containers(node, found) {
    if (node !== null && typeof node === 'object') {
        found.push(node);
        for (const key of Object.keys(node)) containers(node[key], found);
    }
    return found;
}

function mutateTree(random, raw) {
    const target = pick(random, containers(raw, []));
    const keys = Object.keys(target);
    const key = keys.length ? pick(random, keys) : 'x';
    const value = JSON.parse(JSON.stringify(pick(random, VALUES)));
    const kind = Math.floor(random() * 8);
    if (kind === 0 && Array.isArray(target)) target.splice(Number(key) || 0, 1);
    else if (kind === 0) delete target[key];
    else if (kind === 1 && Array.isArray(target)) target.push(value);
    else if (kind === 1) target[pick(random, ['extra', 'winner', 'turn', 'phase', 'shots'])] = value;
    else if (kind === 2 && typeof target[key] === 'number') target[key] += random() < 0.5 ? 1 : -1;
    else if (kind === 3 && keys.length > 1) {
        const other = pick(random, keys);
        [target[key], target[other]] = [target[other], target[key]];
    } else if (kind === 4 && Array.isArray(target) && keys.length) target.push(JSON.parse(JSON.stringify(target[key])));
    else if (kind === 5 && typeof target[key] === 'number') target[key] = Math.floor(random() * 144);
    else if (kind === 6 && typeof target[key] === 'number') target[key] = String(target[key]);
    else target[key] = value;
}

function mutateText(random, text) {
    const at = Math.floor(random() * text.length);
    const char = pick(random, ['0', '1', '9', '-', '.', ',', '[', ']', '{', '}', '"', 'e', ' ', '\n', '\\', 'n', '\u0000', 'ä']);
    switch (Math.floor(random() * 5)) {
    case 0: return text.slice(0, at);
    case 1: return text.slice(0, at) + char + text.slice(at);
    case 2: return text.slice(0, at) + char + text.slice(at + 1);
    case 3: return text.slice(0, at) + text.slice(at + 1);
    default: return text.slice(0, at) + text.slice(at + Math.floor(random() * 30));
    }
}

test('fuzzed saves are judged correctly, never throw and never harm the session', () => {
    const random = prng(987654);
    const saves = sampleSaves();
    // Targets in every phase, one of them in the middle of a placement with undo steps.
    const targets = saves.slice(0, 20).map(text => restored(text));
    const editing = started({ variant: 'gross' });
    ok(editing.acceptHandover());
    ok(editing.randomFleet());
    ok(editing.placeShip(6, 0, 0, false).ok ? editing.undo() : editing.randomFleet());
    targets.push(editing);
    const before = targets.map(snapshot);
    for (const text of saves) assert.equal(judge(text), '', 'the judge accepts real saves');

    const tally = { '': 0, json: 0, schema: 0, inhalt: 0 };
    for (let n = 0; n < 15000; n++) {
        let text = pick(random, saves);
        if (random() < 0.8) {
            const raw = JSON.parse(text);
            const rounds = 1 + Math.floor(random() * 2);
            for (let i = 0; i < rounds; i++) mutateTree(random, raw);
            text = JSON.stringify(raw);
        } else {
            text = mutateText(random, text);
        }
        const expected = judge(text);
        const at = n % targets.length;
        const session = expected === '' ? Rules.createSession() : targets[at];
        const answer = session.restore(text);
        assert.equal(answer.reason, expected, text);
        tally[expected]++;
        if (expected === '') {
            const raw = JSON.parse(text);
            if (raw.phase === 'aufstellung') raw.phase = 'uebergabe';
            assert.deepEqual(JSON.parse(session.serialize()), JSON.parse(JSON.stringify(raw)));
            if (raw.phase !== 'leer') assert.equal(session.publicView().log.length, raw.shots.length);
        } else {
            refused(answer, expected);
            assert.equal(snapshot(session), before[at]);
        }
    }
    for (const reason of Object.keys(tally)) assert.ok(tally[reason] > 100, `${reason}: ${tally[reason]}`);
});

test('the save contains the canonical state and nothing derived', () => {
    const session = battle({ variant: 'standard', first: 0 }, 5);
    playOut(session, prng(5), 0.5);
    const raw = JSON.parse(session.serialize());
    assert.deepEqual(Object.keys(raw), ['schema', 'serial', 'rules', 'names', 'first', 'phase', 'placing', 'confirmed',
        'fleets', 'shots']);
    assert.equal(raw.schema, Rules.SCHEMA);
    assert.deepEqual(raw.shots, session.publicView().log.map(entry => [entry.shooter, entry.index]));
    assert.equal(secretFleets(session)[0].length, 5);
    assert.ok(session.serialize().length < 4000);
});

test('the longest possible save stays below the size limit', () => {
    // gross with every field fired at: 144 shots of the winner, 143 of the loser.
    const rows = [[0, 0, false], [2, 0, false], [4, 0, false], [6, 0, false], [8, 0, false], [10, 0, false], [10, 5, false]];
    const session = battle({ variant: 'gross', first: 0, names: ['ÄÄÄÄÄÄÄÄÄÄÄÄÄÄ', 'ÖÖÖÖÖÖÖÖÖÖÖÖÖÖ'] }, 1, [rows, rows]);
    const ships = secretFleets(session)[0];
    const hull = [];
    ships.forEach(ship => hull.push(...Rules.cellsOf(ship, 12)));
    const order = [];
    for (let i = 0; i < 144; i++) if (!hull.includes(i)) order.push(i);
    for (const index of order.concat(hull)) {
        ok(shoot(session, index));
        if (session.publicView().phase === 'gefecht') ok(shoot(session, index));
    }
    assert.equal(session.publicView().log.length, 287);
    assertRoundTrip(session);
});
