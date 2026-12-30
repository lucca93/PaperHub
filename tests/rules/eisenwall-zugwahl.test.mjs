// IRON WALL: everyone always has a sensible move, and no move surprises with consequences nobody saw.
// Tanks are never stuck in the ground, rounds end correctly, first-move advantage and starting spots are balanced.
//
// Cross-check with another version of the rules: EISENWALL_REGELN=file:///.../rules/ node --test <file>

import test from 'node:test';
import assert from 'node:assert/strict';
import { quota } from '../../tools/eisenwall-balance.mjs';

const RULES = process.env.EISENWALL_REGELN || new URL('../../modules/ch.paperhub.panzerschlacht/rules/', import.meta.url);
const load = name => import(new URL(name + '.mjs', RULES));
const Match = await load('match'), Tanks = await load('tanks'), Terrain = await load('terrain'), Det = await load('det');
const { createMatch, restoreMatch } = Match;
const { TANKS, tankById, turretOf } = Tanks;
const { AMMO, SKILLS, ammoById, skillById } = await load('arsenal');
const { LANDS, landById } = await load('lands');
const { generate } = await load('generate');
const { makeWorld, shoot, rawDamage } = await load('ballistics');
const { createTerrain, N, W } = Terrain;
const { random, hash, noise } = Det;

const SOIL = 1, ROCK = 2, BEDROCK = 7;
const other = player => 1 - player;

function flatColumns(top = 300, material = ROCK) {
    return Array.from({ length: N }, () => [[top, 500, material], [500, 520, BEDROCK]]);
}

function checkOf(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

/** Save with changed content and a correct checksum. */
function changed(match, change) {
    const raw = JSON.parse(match.serialize());
    change(raw.data.state, raw.data);
    raw.check = checkOf(JSON.stringify(raw.data));
    const result = restoreMatch(JSON.stringify(raw));
    assert.ok(result, 'Teststand ist gültig');
    return result;
}

/** Undamaged tanks on given ground, no wind, Anna to move. */
function arena({ columns = flatColumns(), x = [200, 800], y = [300, 300], wish = {}, change }) {
    const match = createMatch(Object.assign({ names: ['Anna', 'Ben'], land: 'huegel', first: 0, wind: 0, rounds: 3 }, wish), 7);
    return changed(match, (state, data) => {
        data.terrain.columns = columns.map(column => [].concat(...column));
        state.decor = [];
        state.tanks.forEach((tank, i) => Object.assign(tank, { x: x[i], y: y[i], tilt: 0, hp: tankById(state.wish.tanks[i]).hp }));
        if (change) change(state);
    });
}

const groundOf = match => createTerrain(match.terrain().columns, landById(match.view().land));

/** Is the turret stuck in the ground? Checked independently of the rules. */
function turretBuried(ground, tank) {
    const turret = turretOf(tank);
    if (ground.solidAt(turret.x, turret.y)) return true;
    for (let k = 0; k < 8; k += 1) {
        const a = k * Math.PI / 4;
        if (ground.solidAt(turret.x + 11 * Math.cos(a), turret.y + 11 * Math.sin(a))) return true;
    }
    return false;
}

/** Angles towards the opponent at which a strong shot leaves the barrel without hitting the shooter. */
function openAngles(match, me = match.view().active) {
    const view = match.view(), side = view.tanks[other(me)].x > view.tanks[me].x ? 1 : -1;
    const world = makeWorld(groundOf(match), view.tanks, landById(view.land).gravity, 0), standard = ammoById('standard');
    return [40, 45, 50, 55, 60, 65, 70, 75, 80].filter(raise => {
        const flight = shoot(world, me, standard, side > 0 ? raise : 180 - raise, 80);
        const found = rawDamage(world.shapes, flight.bursts, standard, 1);
        return found.direct[me] + found.blast[me] === 0;
    }).length;
}

/** A few craters under and next to both tanks. */
function battle(match, r, shots) {
    for (let n = 0; n < shots && match.view().phase === 'zug'; n += 1) {
        const view = match.view(), me = view.active, gap = Math.abs(view.tanks[0].x - view.tanks[1].x);
        const raise = r.int(50, 72), gravity = landById(view.land).gravity;
        const power = 100 * Math.sqrt(Math.max(0.05, (gap + r.int(-70, 70)) * gravity / (1350 * Math.sin(raise * Math.PI / 90))));
        match.load(r.pick(['standard', 'gelaende', 'spreng', 'streu']));
        match.aim(view.tanks[other(me)].x > view.tanks[me].x ? raise : 180 - raise);
        match.charge(Math.max(10, Math.min(100, Math.round(power))));
        match.fire(view.turn);
    }
}

// ---------------------------------------------------------------------------
// Never in the ground, never without a move
// ---------------------------------------------------------------------------

test('der eigene Wall hält den Panzer auf, statt ihn zu verschlucken', () => {
    let driven = 0;
    for (const land of LANDS) {
        for (const type of TANKS) {
            for (let seed = 1; seed <= 3; seed += 1) {
                const match = createMatch({ land: land.id, first: seed % 2, wind: 0, tanks: [type.id, type.id] }, seed * 37);
                if (!match.useSkill('verstaerkung').ok) continue;
                const me = match.view().active, hint = `${land.id} ${type.id} Seed ${seed}`;
                const saved = match.serialize(), start = match.view().tanks[me].x, way = me === 0 ? 1 : -1;
                for (let far = 20; far <= type.reach; far += 9) {
                    const twin = restoreMatch(saved);
                    if (!twin.drive(start + way * far).ok) continue;
                    driven += 1;
                    assert.ok(!turretBuried(groundOf(twin), twin.view().tanks[me]), `${hint} nach ${far}: Turm im Wall`);
                    assert.ok(openAngles(twin, me) >= 3, `${hint} nach ${far}: nur Eigentreffer`);
                }
            }
        }
    }
    assert.ok(driven > 100, 'gefahren: ' + driven);
});

test('Notfallverlegung führt nie in Häuser, Felsen oder Gruben', () => {
    let moved = 0, refused = 0;
    for (const land of LANDS) {
        for (let seed = 1; seed <= 40; seed += 1) {
            const match = createMatch({ land: land.id, first: seed % 2, wind: 0 }, seed * 101), r = random(seed);
            battle(match, r, 2 * (seed % 3));
            if (match.view().phase !== 'zug') continue;
            const me = match.view().active, hint = `${land.id} Seed ${seed}`;
            if (!match.useSkill('verlegung').ok) {
                refused += 1;
                continue;
            }
            moved += 1;
            assert.ok(!turretBuried(groundOf(match), match.view().tanks[me]), hint + ': Turm im Boden');
            assert.ok(openAngles(match, me) >= 3, hint + ': Rohr blockiert');
        }
    }
    assert.ok(moved > 230 && refused < moved / 6, moved + ' verlegt, ' + refused + ' abgelehnt');
});

test('nach langem Beschuss bleibt immer ein Schuss, der dem Schützen nicht schadet', () => {
    for (const land of LANDS) {
        for (let seed = 1; seed <= 12; seed += 1) {
            const match = createMatch({ land: land.id, first: seed % 2, wind: 0, tanks: ['wisent', 'wisent'] }, seed * 59), r = random(seed + 500);
            for (let n = 0; n < 5 && match.view().phase === 'zug'; n += 1) {
                battle(match, r, 2);
                if (match.view().phase !== 'zug') break;
                if (openAngles(match) > 0) continue;
                const span = match.reachable(), saved = match.serialize();
                const free = [span.from, span.to].some(x => {
                    const twin = restoreMatch(saved);
                    twin.drive(x);
                    return twin.view().phase === 'zug' && openAngles(twin) > 0;
                });
                const jump = restoreMatch(saved).useSkill('verlegung').ok;
                assert.ok(free || jump, `${land.id} Seed ${seed} Zug ${n}: kein Zug ohne Eigentreffer`);
            }
        }
    }
});

// ---------------------------------------------------------------------------
// Driving without nasty surprises
// ---------------------------------------------------------------------------

/** Ground that drops from x in steps of rise over run units down to depth. */
function stairs(from, rise, run, depth) {
    const columns = flatColumns();
    for (let i = 0; i < N; i += 1) {
        const x = 2 * i + 1;
        if (x > from) columns[i][0][0] = Math.min(300 + depth, 300 + rise * Math.ceil((x - from) / run));
    }
    return columns;
}

test('wer wegfährt und dem anderen den Halt nimmt, beendet die Runde richtig', () => {
    const lean = hp => {
        const columns = stairs(240, 14, 6, 90);
        return arena({ columns, x: [329, 255], y: [columns[164][0][0], 300], change: state => { state.tanks[1].hp = hp; } });
    };
    const dead = lean(5), last = dead.drive(400);
    assert.ok(last.ok);
    assert.equal(dead.view().tanks[1].alive, false);
    assert.equal(dead.view().phase, 'runde');
    assert.deepEqual(dead.view().result, { winner: 0, reason: 'zerstoert' });
    assert.ok(restoreMatch(dead.serialize()), 'der Stand bleibt lesbar');
    assert.match(last.report.text, /^Anna fährt \d+ Meter nach rechts\. Ben verliert den Halt, stürzt und verliert den Panzer\.$/);

    const hurt = lean(100), drop = hurt.drive(400).report, lost = drop.damage.filter(entry => entry.player === 1);
    assert.ok(lost.length === 1 && lost[0].cause === 'sturz', 'ein Sturz, einmal abgezogen');
    assert.ok(drop.text.endsWith(`Ben verliert den Halt, stürzt und verliert ${lost[0].amount} Lebenspunkte.`), drop.text);
    assert.equal(hurt.view().active, 0, 'der Zug geht weiter');
});

test('der Panzer hält vor dem Abgrund, und reachable() weiss das', () => {
    const match = arena({ columns: stairs(260, 14, 6, 130), y: [300, 430] });
    const span = match.reachable(), answer = match.drive(290);
    assert.ok(answer.ok);
    assert.equal(answer.report.damage.length, 0, answer.report.text);
    assert.equal(match.view().tanks[0].hp, match.view().tanks[0].maxHp);
    assert.ok(span.to < 290);
});

test('forecast() sagt Lage und Folgen jeder Fahrt richtig voraus', () => {
    let trips = 0;
    for (const land of LANDS) {
        for (let seed = 1; seed <= 10; seed += 1) {
            const match = createMatch({ land: land.id, first: seed % 2, wind: 0, tanks: ['luchs', 'luchs'] }, seed * 71), r = random(seed + 40);
            battle(match, r, 2 * (seed % 3));
            if (match.view().phase !== 'zug') continue;
            const saved = match.serialize(), span = match.reachable(), me = match.view().active;
            for (let k = 0; k <= 6; k += 1) {
                const x = Math.round(span.from + (span.to - span.from) * k / 6), seen = match.forecast(x);
                assert.equal(match.serialize(), saved, 'die Vorhersage ändert nichts');
                const twin = restoreMatch(saved), before = twin.view().tanks[me].hp, answer = twin.drive(x);
                assert.equal(seen !== null, answer.ok);
                if (!answer.ok) continue;
                trips += 1;
                const tank = twin.view().tanks[me];
                assert.deepEqual([seen.x, seen.y, seen.tilt], [tank.x, tank.y, tank.tilt], `${land.id} Seed ${seed} nach ${x}`);
                assert.equal(before - tank.hp, seen.fall);
                assert.equal(seen.fall, 0, `${land.id} Seed ${seed} nach ${x}: die Fahrt endet mit einem Sturz`);
                assert.equal(seen.danger, tank.danger);
            }
        }
    }
    assert.ok(trips > 250, 'Fahrten: ' + trips);
    for (const wrong of [NaN, Infinity, '200', null, undefined]) assert.equal(arena({}).forecast(wrong), null);
});

// ---------------------------------------------------------------------------
// End of round and first-move advantage
// ---------------------------------------------------------------------------

test('ein Sieg wird durch Lava oder Wasser nie zum Unentschieden', () => {
    const duel = foeHp => arena({
        columns: flatColumns(400), y: [400, 400], wish: { land: 'vulkan' },
        change: state => {
            state.hazard.level = 370;
            state.tanks[0].hp = 1;
            state.tanks[1].hp = foeHp;
            Object.assign(state.tanks[1], { x: 420 });
        }
    });
    let shot = 0;
    for (let power = 20; power <= 60 && shot === 0; power += 1) {
        const probe = duel(100);
        probe.aim(60);
        probe.charge(power);
        if (probe.fire(probe.view().turn).report.damage.some(entry => entry.player === 1 && entry.cause === 'direkt')) shot = power;
    }
    assert.ok(shot > 0);
    const match = duel(1);
    match.aim(60);
    match.charge(shot);
    match.fire(match.view().turn);
    assert.deepEqual(match.view().result, { winner: 0, reason: 'zerstoert' });
    assert.deepEqual([...match.view().score], [1, 0]);
    assert.equal(duel(100).view().tanks[0].danger, landById('vulkan').hazard.damage, 'die Anzeige kann warnen');
    // If the opponent is still alive, the lava costs as before.
    const slow = duel(100);
    slow.aim(60);
    slow.charge(shot);
    slow.fire(slow.view().turn);
    assert.equal(slow.view().result.winner, 1);
});

test('wer beginnt, startet mit weniger Lebenspunkten', () => {
    assert.ok(Match.STARTER_HANDICAP > 0);
    for (const first of [0, 1]) {
        for (const type of TANKS) {
            const view = createMatch({ first, tanks: [type.id, type.id] }, 5).view();
            assert.equal(view.opener, first);
            assert.equal(view.tanks[first].hp, type.hp - Match.STARTER_HANDICAP);
            assert.equal(view.tanks[other(first)].hp, type.hp);
            assert.equal(view.roundStats[first].hp, view.tanks[first].hp);
        }
    }
});

test('keine auswendig gelernte Einstellung trifft in der Mehrzahl der Runden', () => {
    const standard = ammoById('standard'), rounds = 40;
    for (const land of LANDS) {
        const hits = {};
        for (let seed = 1; seed <= rounds; seed += 1) {
            const g = generate(land.id, seed * 577), ground = createTerrain(g.columns, land);
            const tanks = g.starts.map(x => Object.assign({ x }, Tanks.poseAt(ground, x, ground.surfaceAt(x))));
            const world = makeWorld(ground, tanks, land.gravity, 0);
            for (const angle of [50, 60, 70]) {
                for (let power = 36; power <= 100; power += 4) {
                    const found = rawDamage(world.shapes, shoot(world, 0, standard, angle, power).bursts, standard, 1);
                    const key = angle + '/' + power;
                    if (found.direct[1] + found.blast[1] >= 5) hits[key] = (hits[key] || 0) + 1;
                }
            }
        }
        const best = Object.keys(hits).sort((a, b) => hits[b] - hits[a])[0];
        assert.ok(hits[best] <= 0.6 * rounds, `${land.id}: ${best} trifft in ${hits[best]} von ${rounds} Runden`);
    }
});

// ---------------------------------------------------------------------------
// Ammunition and abilities pay off
// ---------------------------------------------------------------------------

test('jede Munition ist irgendwo besser als standard, keine überall', () => {
    const strength = ammo => ({ direct: ammo.direct * (ammo.id === 'mehrfach' ? 3 : 1), blast: ammo.blast, radius: ammo.radius, crater: ammo.crater });
    const plain = strength(ammoById('standard'));
    for (const ammo of AMMO) {
        if (ammo.harmless || ammo.id === 'standard' || ammo.id === 'streu') continue;
        const own = strength(ammo);
        assert.ok(own.direct > plain.direct || own.blast > plain.blast || own.radius > plain.radius, ammo.id);
    }
    const spread = ammoById('gelaende');
    assert.ok(spread.direct + spread.blast >= 1.2 * plain.direct, 'ein Volltreffer mit der Geländemunition ist kein verschenkter Zug');
    assert.ok(ammoById('bohr').direct + ammoById('bohr').blast < 2.2 * plain.direct, 'zwei Bohrtreffer beenden keine Runde');
});

test('ein tiefer Krater unter dem Gegner tut weh', () => {
    const deep = ammoById('gelaende');
    const match = arena({ columns: flatColumns(300, SOIL), x: [200, 640] });
    let worst = 0, falls = 0;
    for (let power = 40; power <= 80; power += 1) {
        const twin = restoreMatch(match.serialize());
        twin.load(deep.id);
        twin.aim(60);
        twin.charge(power);
        const damage = twin.fire(twin.view().turn).report.damage.filter(entry => entry.player === 1);
        const sum = damage.reduce((total, entry) => total + entry.amount, 0);
        if (damage.some(entry => entry.cause === 'sturz')) falls += 1;
        worst = Math.max(worst, sum);
    }
    assert.ok(falls > 0, 'der Gegner stürzt in den Krater');
    assert.ok(worst > 1.2 * ammoById('standard').direct, 'höchster Schaden ' + worst);
});

test('Notfallverlegung kostet den Zug nicht', () => {
    assert.equal(skillById('verlegung').endsTurn, false);
    for (const skill of SKILLS) assert.equal(/Beendet den Zug/.test(skill.note), skill.endsTurn, skill.id);
});

test('die Balancemessung nennt zu jeder Quote ihren Bereich', () => {
    assert.equal(quota(50, 100).trim(), '50.0 % [40.4 to 59.6]');
    assert.equal(quota(0, 0), '-');
    const width = games => Number(quota(games / 2, games).match(/ to ([\d.]+)/)[1]) - 50;
    assert.ok(width(100) > 9 && width(3000) < 1.9);
});

// ---------------------------------------------------------------------------
// Speed
// ---------------------------------------------------------------------------

test('wave() rechnet genau wie noise()', () => {
    const r = random(9);
    for (let n = 0; n < 40; n += 1) {
        const seed = hash(n, 3, 1), smooth = Det.wave(seed), step = r.range(0.004, 0.6);
        let x = r.range(-50, 50);
        for (let k = 0; k < 400; k += 1) {
            assert.equal(smooth(x), noise(x, seed));
            x += r.chance(0.05) ? r.range(-9, 9) : step;
        }
    }
});

test('Speichern nach dem Zielen rechnet das Gelände nicht neu', () => {
    const match = createMatch({ land: 'stadt', first: 0 }, 3), power = match.view().tanks[0].power;
    match.fire(match.view().turn);
    let quick = Infinity, whole = Infinity;
    for (let n = 0; n < 60; n += 1) {
        match.charge(30 + n);
        let start = performance.now();
        const text = match.serialize();
        quick = Math.min(quick, performance.now() - start);
        const twin = restoreMatch(text);
        start = performance.now();
        const again = twin.serialize();
        whole = Math.min(whole, performance.now() - start);
        assert.equal(again, text);
    }
    assert.ok(power > 0 && quick < 0.6 * whole, `nach dem Zielen ${quick.toFixed(3)} ms, vollständig ${whole.toFixed(3)} ms`);
});
