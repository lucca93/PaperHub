// IRON WALL campaign: battle with n units. Plus fixed checksums of the duel, which also uses the shared
// files ballistics.mjs and tanks.mjs and must not change.

import test from 'node:test';
import assert from 'node:assert/strict';
import { slowness } from './eisenwall-tempo.mjs';

const RULES = new URL('../../modules/ch.paperhub.panzerschlacht/rules/', import.meta.url);
const load = name => import(new URL(name, RULES));
const { createBattle, restoreBattle, checkSetup, extraText, GOAL_KINDS, EXTRA_KINDS, SHOT_AP } = await load('campaign/battle.mjs');
const { WEATHERS, weatherById, weatherText, windRange, gripFor } = await load('campaign/weather.mjs');
const { SHELLS, shellById } = await load('campaign/shells.mjs');
const { BUILDINGS } = await load('campaign/buildings.mjs');
const { createMatch } = await load('match.mjs');
const { makeWorld, shoot } = await load('ballistics.mjs');
const { shapeOf, inShape, shapeDistance, driveTank, minX, HULL_HALF, TANK_GAP } = await load('tanks.mjs');
const { createTerrain, validColumns, N, H } = await load('terrain.mjs');
const { LANDS, landById } = await load('lands.mjs');
const { random, hash } = await load('det.mjs');

/** Random battles in an endurance run. Thorough: set the environment variable EISENWALL_GEFECHTE=300. */
const BATTLES = Number(process.env.EISENWALL_GEFECHTE) || 24;

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

const SOIL = 1, ROCK = 2, BEDROCK = 7, TOP = 400;

function checkOf(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

/** Changes the save and recalculates the checksum: this way only the content checks still apply. */
function forged(battle, change) {
    const raw = JSON.parse(battle.serialize());
    change(raw.data.state, raw.data);
    raw.check = checkOf(JSON.stringify(raw.data));
    return JSON.stringify(raw);
}

function altered(battle, change) {
    const next = restoreBattle(forged(battle, change));
    assert.ok(next, 'Teststand ist gültig');
    return next;
}

function values(more) {
    return Object.assign({
        hp: 100, armor: 0, resist: 0, force: 1, blast: 1, spread: 0, preview: 0.3, reach: 90, fuel: 300, climb: 34,
        ap: 3, size: 1, weapon: null, abilities: []
    }, more);
}

function me(more, stats) {
    return Object.assign({
        side: 0, kind: 'panzer', name: 'Anna', title: '', look: { type: 'keiler', paint: 'oliv', emblem: 'baer' }, stats: values(stats),
        shells: {}, wave: 0, place: 0.2, brain: null, boss: null, own: true
    }, more);
}

function foe(name, place, more, stats) {
    return Object.assign({
        side: 1, kind: 'panzer', name: name, title: '', foe: name.toLowerCase(), look: { type: 'luchs' }, stats: values(stats),
        shells: {}, wave: 0, place: place, brain: { level: 'anfaenger', style: 'offensiv' }, boss: null
    }, more);
}

function build(side, type, name, place, more, stats) {
    return Object.assign({
        side: side, kind: 'bau', name: name, look: { type: type }, stats: values(Object.assign({ hp: 80, reach: 0, fuel: 0, climb: 0, ap: 0 }, stats)),
        shells: {}, wave: 0, place: place, brain: null, boss: null
    }, more);
}

function setupOf(units, more) {
    return Object.assign({
        mission: 'probe', land: 'huegel', weather: 'klar', seedField: 5, turnLimit: 20, goal: { kind: 'vernichten' }, extras: [], units: units
    }, more);
}

function flat(material) {
    return Array.from({ length: N }, () => [TOP, 500, material || SOIL, 500, H, BEDROCK]);
}

/** Battle on level ground, no wind, units exactly at place. change modifies the save further. */
function arena(units, more, change) {
    const setup = setupOf(units, more);
    assert.equal(checkSetup(setup), '');
    const battle = createBattle(setup, 7);
    assert.ok(battle, 'Gefecht entsteht');
    return altered(battle, (state, data) => {
        data.terrain.columns = flat();
        state.decor = [];
        state.wind = 0;
        state.units.forEach((unit, i) => {
            if (unit.here) Object.assign(unit, { x: Math.round(units[i].place * 1080), y: TOP, tilt: 0 });
        });
        if (change) change(state, data);
    });
}

function ok(answer) {
    assert.equal(answer.ok, true, answer.message);
    return answer.report;
}

function no(answer, reason) {
    assert.equal(answer.ok, false);
    assert.equal(answer.reason, reason);
    assert.ok(answer.message.length > 5);
}

function shot(battle, ammo, angle, power) {
    ok(battle.load(ammo));
    ok(battle.aim(angle));
    ok(battle.charge(power));
    return ok(battle.fire(battle.view().turn));
}

/** Power at which this angle hits tank nr directly (or satisfies want). */
function powerFor(battle, ammo, angle, nr, want) {
    const text = battle.serialize();
    const right = want || (report => report.damage.some(entry => entry.player === nr && entry.cause === 'direkt'));
    for (let power = 12; power <= 100; power += 1) {
        const probe = restoreBattle(text);
        ok(probe.load(ammo));
        if (!probe.charge(power).ok) break;
        if (right(shot(probe, ammo, angle, power))) return power;
    }
    assert.fail('keine Stärke trifft ' + nr);
}

function hit(battle, ammo, nr, angle, want) {
    const lift = angle || 45;
    return shot(battle, ammo, lift, powerFor(battle, ammo, lift, nr, want));
}

function skip(battle) {
    return ok(battle.endTurn(battle.view().turn));
}

/** Ends turns until the player is up again. -> all reports */
function around(battle) {
    const reports = [skip(battle)];
    while (battle.view().phase === 'zug' && !battle.view().tanks[battle.view().active].own) reports.push(skip(battle));
    return reports;
}

function lost(report, nr, causes) {
    return report.damage.filter(entry => entry.player === nr && (!causes || causes.includes(entry.cause))).reduce((sum, entry) => sum + entry.amount, 0);
}

// ---------------------------------------------------------------------------
// Duel unchanged
// ---------------------------------------------------------------------------

/** Plays a game following a fixed pattern and returns the checksum of all intermediate states. */
function duel(seed) {
    const r = random(hash(seed, 41, 9)), types = ['luchs', 'keiler', 'wisent', 'kranich'];
    const ammo = ['standard', 'spreng', 'mehrfach', 'abprall', 'bohr', 'gelaende', 'streu', 'rauch'];
    const skills = ['reparatur', 'schild', 'treibstoff', 'verlegung', 'verstaerkung'];
    const land = ['alpen', 'arktis', 'wueste', 'stadt', 'huegel', 'vulkan', 'fjord', 'mond'][seed % 8];
    // The names are stored in the save. Since 1.3.0 they default to "Person n", the checksums date from 1.0.0.
    const names = ['Spieler 1', 'Spieler 2'];
    const match = createMatch({ land: land, tanks: [r.pick(types), r.pick(types)], rounds: 3, wind: 3, names: names }, seed);
    let check = 0;
    for (let n = 0; n < 60 && match.view().phase !== 'ende'; n += 1) {
        const view = match.view();
        if (view.phase === 'runde') match.nextRound();
        else {
            if (r() < 0.4) match.drive(1080 * r());
            if (r() < 0.3) match.useSkill(r.pick(skills));
            const now = match.view(), tank = now.tanks[now.active], lift = r.int(35, 75);
            match.aim(now.tanks[1 - now.active].x > tank.x ? lift : 180 - lift);
            match.charge(r.int(35, 95));
            match.load(r.pick(ammo));
            match.fire(now.turn);
        }
        check = (Math.imul(check, 31) + checkOf(match.serialize()) + checkOf(JSON.stringify(match.preview()))) >>> 0;
    }
    return check;
}

test('Duell: Prüfzahlen fester Partien wie in Fassung 1.0.0', () => {
    const expected = [
        2450135495, 1275595076, 79791192, 1716871138, 258187642, 3468896, 3864300999, 4013573260,
        2382029115, 364348710, 1354524164, 650461683, 2418032722, 376495237, 1311266515, 979018954
    ];
    assert.equal(expected.length, 16);
    expected.forEach((check, seed) => assert.equal(duel(seed), check, 'Partie ' + seed));
});

// ---------------------------------------------------------------------------
// Shared files with n units
// ---------------------------------------------------------------------------

test('Trefferflächen: Massstab und Bauten', () => {
    const small = shapeOf({ x: 500, y: 400, tilt: 0 }), large = shapeOf({ x: 500, y: 400, tilt: 0, size: 1.4 });
    assert.equal(inShape(small, 500 + HULL_HALF + 5, 390), false);
    assert.equal(inShape(large, 500 + HULL_HALF + 5, 390), true);
    for (const kind of BUILDINGS) {
        const shape = shapeOf({ x: 500, y: 400, tilt: 0, box: kind });
        assert.equal(inShape(shape, 500, 400 - kind.height + 1), true, kind.id);
        assert.equal(inShape(shape, 500 + kind.half + 2, 395), false, kind.id);
        assert.equal(inShape(shape, 500, 400 - kind.height - 2), false, kind.id);
        assert.equal(shapeDistance(shape, 500 + kind.half + 10, 395), 10, kind.id);
    }
});

test('Flug: jede Einheit hält auf, Wracks und nicht eingetroffene nicht', () => {
    const terrain = createTerrain(Array.from({ length: N }, () => [[TOP, 500, SOIL], [500, H, BEDROCK]]), landById('huegel'));
    const at = (x, more) => Object.assign({ x: x, y: TOP, tilt: 0 }, more), ammo = shellById('standard');
    const hitBy = tanks => {
        const list = [];
        for (let power = 20; power <= 70; power += 1) {
            const flight = shoot(makeWorld(terrain, tanks, 1, 0), 0, ammo, 45, power).bursts[0].hit;
            if (flight >= 0 && !list.includes(flight)) list.push(flight);
        }
        return list.join();
    };
    assert.equal(hitBy([at(200), at(400), at(600)]), '1,2');
    assert.equal(hitBy([at(200), at(400, { alive: false }), at(600)]), '2');
    assert.equal(hitBy([at(200), at(400), at(600, { incoming: true })]), '1');
});

test('Fahren: Liste von Hindernissen mit eigenen Abständen', () => {
    const terrain = createTerrain(Array.from({ length: N }, () => [[TOP, 500, SOIL], [500, H, BEDROCK]]), landById('huegel'));
    const limits = others => ({ fuel: 900, reach: 900, maxClimb: 34, grip: 36, otherX: others, fall: 16 });
    const tank = { x: 300, y: TOP, tilt: 0 };
    assert.equal(driveTank(terrain, tank, 900, limits([{ x: 600, gap: 100 }, { x: 800, gap: 74 }])).x, 500);
    assert.equal(driveTank(terrain, tank, 900, limits(600)).x, 600 - TANK_GAP);
    assert.equal(driveTank(terrain, tank, 900, limits([])).x, 900);
    assert.ok(driveTank(terrain, Object.assign({ size: 1.4 }, tank), 0, limits([])).x >= minX(1.4));
});

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

test('checkSetup nennt den Fehler, createBattle liefert dann null', () => {
    const good = () => setupOf([me(), foe('Berta', 0.8)]);
    assert.equal(checkSetup(good()), '');
    const wrong = [
        s => { s.land = 'nirgendwo'; }, s => { s.weather = 'hagel'; }, s => { s.turnLimit = 0; }, s => { s.units.pop(); },
        s => { s.units[1].own = true; }, s => { delete s.units[0].own; }, s => { s.units[1].wave = 2; },
        s => { s.units[1].stats.hp = 0; }, s => { s.units[1].stats.armor = NaN; }, s => { s.units[1].shells = { kuchen: 2 }; },
        s => { s.units[1].kind = 'bau'; }, s => { s.goal = { kind: 'boss' }; }, s => { s.goal = { kind: 'verteidigen', rounds: 5 }; },
        s => { s.goal = { kind: 'ueberleben' }; }, s => { s.goal = { kind: 'zerstoeren', targets: [0] }; }, s => { s.goal = { kind: 'tanzen' }; },
        s => { s.extras = [{ id: 'a', kind: 'unbekannt', value: 1 }]; }, s => { s.extras = [{ id: 'a', kind: 'geschosse', value: 3 }]; },
        s => { s.units[1].stats.abilities = [{ kind: 'zaubern', name: 'x', stock: 1, ap: 1 }]; },
        s => { s.units[1].stats.abilities = [{ kind: 'reparatur', name: 'x', stock: 1, ap: 1 }]; },
        s => { s.units[1].boss = { rules: [{ kind: 'front', factor: 0.5, text: '' }], phases: [] }; },
        s => { s.units[1].place = 2; }, s => { s.units = Array.from({ length: 20 }, () => s.units[1]); }
    ];
    wrong.forEach((change, i) => {
        const setup = good();
        change(setup);
        assert.notEqual(checkSetup(setup), '', 'Fall ' + i);
        assert.equal(createBattle(setup, 1), null, 'Fall ' + i);
    });
    for (const raw of [null, 3, 'x', [], {}]) assert.equal(createBattle(raw, 1), null);
});

test('Aufstellen: jedes Land, acht Einheiten, ohne Berührung, an festem Ort, spielbar', () => {
    for (const land of LANDS) {
        for (let seed = 1; seed <= 3; seed += 1) {
            const units = [me({ place: 0.16 }), build(0, 'basis', 'Basis', 0.05), foe('Berta', 0.5), foe('Carl', 0.6), foe('Dora', 0.7),
                foe('Emil', 0.8, {}, { size: 1.3 }), build(1, 'geschuetzturm', 'Turm', 0.89, { brain: { level: 'veteran', style: 'stationaer' } }, { ap: 2 }),
                build(1, 'generator', 'Generator', 0.96)];
            const battle = createBattle(setupOf(units, { land: land.id, seedField: seed }), seed), name = land.id + ' ' + seed;
            assert.ok(battle, name);
            const view = battle.view();
            assert.ok(validColumns(battle.terrain().columns), name);
            view.tanks.forEach((tank, i) => {
                assert.ok(Math.abs(tank.x - units[i].place * 1080) <= 200, name + ' ' + tank.name + ' steht bei ' + tank.x);
                assert.equal(tank.danger, 0, name);
                const top = x => battle.terrain().columns[Math.floor(x / 2)][0][0], half = HULL_HALF * tank.size;
                if (tank.box === null) assert.ok(Math.min(top(tank.x - half), top(tank.x + half)) <= top(tank.x) + 10, name + ' ' + tank.name + ' schwebt auf einer Kuppe');
                view.tanks.forEach((other, k) => {
                    if (k <= i) return;
                    const half = unit => unit.box ? unit.box.half : HULL_HALF * unit.size;
                    assert.ok(Math.abs(other.x - tank.x) >= half(tank) + half(other), name + ' ' + tank.name + ' und ' + other.name);
                });
            });
            assert.ok(view.order.length === 6 && view.order[0] === 0);
        }
    }
});

test('gleicher Startwert, gleiches Gefecht', () => {
    const setup = setupOf([me({}, { spread: 2 }), foe('Berta', 0.7), foe('Carl', 0.9)], { weather: 'sturm' });
    const run = seed => {
        const battle = createBattle(setup, seed);
        for (let n = 0; n < 9; n += 1) shot(battle, 'standard', battle.view().tanks[battle.view().active].own ? 50 : 130, 60) && battle.endTurn(battle.view().turn);
        return battle.serialize();
    };
    assert.equal(run(3), run(3));
    assert.notEqual(run(3), run(4));
});

// ---------------------------------------------------------------------------
// Turn and action points
// ---------------------------------------------------------------------------

test('Reihenfolge: der Spieler zuerst, dann jeder Gegner, danach die nächste Runde', () => {
    const battle = arena([foe('Berta', 0.7), me({ place: 0.2 }), foe('Carl', 0.9), build(1, 'depot', 'Depot', 0.5)]);
    const seen = [];
    for (let n = 0; n < 6; n += 1) {
        const view = battle.view();
        seen.push(view.round + ':' + view.active);
        assert.equal(view.tanks[view.active].ap, 3);
        skip(battle);
    }
    assert.deepEqual(seen, ['1:1', '1:0', '1:2', '2:1', '2:0', '2:2']);
    assert.deepEqual(battle.view().order, [1, 0, 2]);
    no(battle.endTurn(3), 'zug');
    no(battle.fire(3), 'zug');
});

test('Aktionspunkte: Schuss kostet zwei und geht einmal je Zug, Fahrt je angefangene Weite', () => {
    const battle = arena([me({}, { ap: 5, reach: 50 }), foe('Berta', 0.9)]);
    const range = battle.reachable();
    assert.deepEqual([range.from, range.to, range.shotTo], [36, 216 + 250, 216 + 150]);
    const plan = battle.forecast(246);
    assert.deepEqual([plan.x, plan.distance, plan.ap], [246, 30, 1]);
    ok(battle.drive(246));
    let tank = battle.view().tanks[0];
    assert.deepEqual([tank.ap, tank.reachLeft, tank.fuel], [4, 20, 270]);
    ok(battle.drive(266));       // the started point is still enough
    tank = battle.view().tanks[0];
    assert.deepEqual([tank.ap, tank.reachLeft], [4, 0]);
    ok(battle.drive(267));
    shot(battle, 'standard', 60, 40);
    tank = battle.view().tanks[0];
    assert.deepEqual([tank.ap, tank.reachLeft, tank.shot.ready], [1, 49, false]);
    no(battle.fire(battle.view().turn), 'geschossen');
    ok(battle.drive(367));       // 49 paid metres and one point
    assert.equal(battle.view().active, 1, 'ohne Punkte und Strecke endet der Zug von selbst');
    assert.equal(battle.view().tally.turns, 1);
});

test('bezahlte Strecke bleibt nach dem letzten Punkt nutzbar', () => {
    const battle = arena([me({}, { ap: 3, reach: 90 }), foe('Berta', 0.9)]);
    ok(battle.drive(226));
    shot(battle, 'standard', 60, 40);
    let view = battle.view();
    assert.deepEqual([view.active, view.tanks[0].ap, view.tanks[0].reachLeft], [0, 0, 80]);
    ok(battle.drive(302));
    assert.equal(battle.view().active, 1, 'unter zehn Metern Rest endet der Zug');
});

test('Eingaben: Grenzen und Ablehnungen ändern nichts', () => {
    const battle = arena([me({ shells: { spreng: 1 } }), foe('Berta', 0.8)]), before = battle.serialize();
    no(battle.aim(181), 'wert');
    no(battle.aim(1.5), 'wert');
    no(battle.charge(9), 'wert');
    no(battle.charge(101), 'wert');
    no(battle.load('emp'), 'munition');
    no(battle.load('neben'), 'munition');
    no(battle.load('toString'), 'munition');
    no(battle.drive(NaN), 'wert');
    no(battle.drive(216), 'ziel');
    no(battle.useAbility('schild'), 'faehigkeit');
    assert.equal(battle.forecast('x'), null);
    assert.equal(battle.serialize(), before);
});

// ---------------------------------------------------------------------------
// Shot
// ---------------------------------------------------------------------------

test('Schaden: Kraft, Panzerung, Durchschlag, eigener Treffer', () => {
    const fight = (own, other) => arena([me({ shells: { lanze: 1 } }, own), foe('Berta', 0.6, {}, Object.assign({ hp: 200 }, other))]);
    assert.equal(lost(hit(fight({}, {}), 'standard', 1), 1, ['direkt']), 30);
    assert.equal(lost(hit(fight({ force: 1.2 }, { armor: 0.5 }), 'standard', 1), 1, ['direkt']), 18);
    assert.equal(lost(hit(fight({}, { armor: 0.4 }), 'lanze', 1), 1, ['direkt']), Math.round(42 * (1 - 0.4 * 0.4)));
    const battle = fight({ force: 2 }, {});
    const report = shot(battle, 'standard', 90, 20);
    assert.ok(lost(report, 0) > 0 && lost(report, 0) <= 30, 'die eigene Kanone verstärkt den eigenen Treffer nicht');
    assert.equal(battle.view().tally.friendly > 0, true);
});

test('Streuung: Anzeige gilt, Abweichung bleibt darin, 0 trifft immer gleich', () => {
    const battle = arena([me({ shells: { energie: 9 } }, { spread: 2 }), foe('Berta', 0.6)]);
    assert.equal(battle.view().tanks[0].spread, 2);
    ok(battle.load('energie'));
    assert.equal(battle.view().tanks[0].spread, 0.8);
    const xs = [];
    for (let seed = 1; seed <= 40; seed += 1) {
        const probe = altered(battle, state => { state.seed = seed; });
        const path = shot(probe, 'standard', 60, 80).paths[0];
        xs.push(Math.atan2(path[1] - path[5], path[4] - path[0]) * 180 / Math.PI);
    }
    assert.ok(Math.max(...xs) - Math.min(...xs) > 1, 'es streut');
    assert.ok(xs.every(angle => Math.abs(angle - 60) < 3.2), 'höchstens 2 Grad, dazu die Krümmung der ersten Meter');
    const still = arena([me(), foe('Berta', 0.6)]);
    const a = shot(altered(still, state => { state.seed = 1; }), 'standard', 60, 80), b = shot(altered(still, state => { state.seed = 2; }), 'standard', 60, 80);
    assert.deepEqual(a.paths, b.paths);
});

test('Brand schadet an eigenen Zugenden, Widerstand mindert, Bauten brennen am Rundenende', () => {
    const battle = arena([me({ shells: { brand: 3 } }), foe('Berta', 0.6, {}, { hp: 200, resist: 0.5 }), build(1, 'depot', 'Depot', 0.8)]);
    const effect = shellById('brand').effect, amount = Math.round(effect.amount / 2);
    const report = hit(battle, 'brand', 1);
    assert.ok(report.effects.some(entry => entry.kind === 'brand' && entry.player === 1));
    assert.equal(battle.view().tanks[1].burning, effect.turns);
    assert.equal(battle.view().fires.length, 1);
    let burned = 0;
    for (let n = 0; n < 5; n += 1) for (const entry of around(battle)) burned += lost(entry, 1, ['brand']);
    assert.equal(burned, amount * effect.turns);
    assert.equal(battle.view().tanks[1].burning, 0);
    hit(battle, 'brand', 2);
    const last = around(battle).pop();
    assert.equal(lost(last, 2, ['brand']), effect.amount, 'der Bau brennt, obwohl er keinen Zug hat');
    assert.ok(/Depot verliert durch den Brand/.test(last.text));
});

test('EMP nimmt Punkte, sperrt Module und bricht einen Schild', () => {
    const kit = [{ kind: 'schild', name: 'Schild', stock: 1, ap: 1, amount: 0.5 }, { kind: 'loeschen', name: 'Löscher', stock: 1, ap: 1 }];
    const battle = arena([me({ shells: { emp: 2 } }), foe('Berta', 0.6, {}, { hp: 300, abilities: kit })]);
    skip(battle);
    ok(battle.useAbility('schild'));
    skip(battle);
    assert.equal(battle.view().tanks[1].shield, true);
    const report = hit(battle, 'emp', 1);
    assert.equal(lost(report, 1, ['direkt']), 0.5 * shellById('emp').direct, 'der Schild halbiert noch');
    assert.equal(battle.view().tanks[1].shield, false);
    skip(battle);
    const tank = battle.view().tanks[1];
    assert.deepEqual([tank.ap, tank.maxAp, tank.stunned], [2, 3, true]);
    ok(battle.useAbility('loeschen'));
    assert.equal(battle.view().tanks[1].stunned, false);
    skip(battle);
    skip(battle);
    assert.equal(battle.view().tanks[1].ap, 3, 'nur ein Zug lang');
    const hard = arena([me({ shells: { emp: 1 } }), foe('Berta', 0.6, {}, { resist: 0.7 })]);
    hit(hard, 'emp', 1);
    skip(hard);
    assert.deepEqual([hard.view().tanks[1].ap, hard.view().tanks[1].stunned], [3, true], 'Widerstand rettet die Punkte');
});

test('EMP lässt auch Einheiten mit zwei Aktionspunkten schiessen', () => {
    for (const ap of [2, 3]) {
        const kit = [{ kind: 'schild', name: 'Schild', stock: 1, ap: 1, amount: 0.5 }];
        const battle = arena([me({ shells: { emp: 3 } }), foe('Berta', 0.6, {}, { hp: 900, ap: ap, abilities: kit })]);
        for (let n = 0; n < 3; n += 1) {
            const report = hit(battle, 'emp', 1);
            assert.ok(report.text.includes(ap === 2 ? 'EMP stört Berta: Module gesperrt.' : 'EMP stört Berta: 1 Aktionspunkt weniger.'), report.text);
            skip(battle);
            const tank = battle.view().tanks[1];
            assert.deepEqual([tank.ap, tank.stunned, tank.shot.ready, tank.abilities[0].ready], [2, true, true, false]);
            skip(battle);
        }
    }
});

test('Rauch stört nur die Gegenseite, auch wenn beide darin stehen', () => {
    const cloud = (by, x) => ({ x: x, y: TOP - 14, r: 90, left: 3, by: by });
    const units = [me({}, { spread: 1 }), foe('Berta', 0.6, {}, { spread: 1 })];
    const seen = clouds => altered(arena(units), state => { state.clouds = clouds; }).view().tanks.map(tank => [tank.smoked, tank.veiled, tank.spread, tank.preview > 0]);
    assert.deepEqual(seen([cloud(0, 216)]), [[false, true, 1, true], [false, false, 10, true]], 'eigener Rauch deckt und blendet nicht');
    assert.deepEqual(seen([cloud(1, 216)]), [[true, false, 10, false], [false, false, 1, true]], 'fremder Rauch blendet und deckt nicht');
    assert.deepEqual(seen([cloud(0, 648)]), [[false, false, 1, true], [true, false, 10, false]]);
    assert.deepEqual(seen([cloud(0, 216), cloud(1, 216)]), [[true, true, 10, false], [false, false, 10, true]]);
    assert.deepEqual(altered(arena(units), state => { state.clouds = [cloud(1, 216)]; }).view().clouds[0].side, 1);
});

test('Rauchgeschoss: wer darin steht, streut mehr, der Schütze nicht. Es hält so viele gegnerische Züge wie angegeben', () => {
    const battle = arena([me({ shells: { rauch: 1 } }), foe('Berta', 0.6)]);
    const smoky = report => report.effects.some(entry => entry.kind === 'rauch' && entry.player === 1);
    hit(battle, 'rauch', 1, 45, smoky);
    assert.match(battle.view().last.text, /Berta steht im Rauch\./);
    assert.deepEqual([battle.view().tally.shots, battle.view().tally.hits], [1, 1]);
    skip(battle);
    const turns = shellById('rauch').effect.turns;
    for (let n = 0; n < turns; n += 1) {
        const tank = battle.view().tanks[1];
        assert.equal(battle.view().active, 1);
        assert.deepEqual([tank.smoked, tank.spread, battle.preview().length], [true, 9, 0]);
        skip(battle);
        if (n < turns - 1) {
            assert.equal(battle.view().tanks[1].veiled, false);
            assert.equal(battle.view().tanks[0].spread, 0, 'der eigene Rauch stört den Schützen nicht');
            skip(battle);
        }
    }
    assert.equal(battle.view().clouds.length, 0);
});

test('Leuchtgeschoss hebt Nacht und Nebel auf, für die eigene Seite und drei Züge', () => {
    const battle = arena([me({ shells: { leucht: 1 } }, { spread: 1, preview: 0.3 }), foe('Berta', 0.6)], { weather: 'nebel' }, state => { state.wind = 0; });
    const fog = weatherById('nebel'), effect = shellById('leucht').effect;
    assert.equal(battle.view().tanks[0].spread, fog.spread);
    assert.equal(battle.view().tanks[0].preview, 0.3 * fog.preview);
    hit(battle, 'leucht', 1, 45, report => report.effects.some(entry => entry.kind === 'leucht'));
    assert.match(battle.view().last.text, /Berta ist beleuchtet\./);
    for (let n = 0; n < effect.turns; n += 1) {
        around(battle);
        assert.equal(battle.view().tanks[1].lit, effect.turns - n);
        assert.equal(battle.view().tanks[0].spread, effect.spread);
        assert.equal(battle.view().tanks[0].preview, 0.3 + effect.preview);
    }
    around(battle);
    assert.equal(battle.view().tanks[1].lit, 0);
    assert.equal(battle.view().tanks[0].spread, fog.spread);
});

test('Stoss schiebt weg, auch über eine Kante. Sturz kostet Lebenspunkte', () => {
    const battle = arena([me({ shells: { stoss: 1 } }), foe('Berta', 0.6, {}, { hp: 200 })]);
    const x = battle.view().tanks[1].x, report = hit(battle, 'stoss', 1);
    assert.ok(battle.view().tanks[1].x > x + 20, 'geschoben auf ' + battle.view().tanks[1].x);
    assert.ok(report.moved.some(move => move.player === 1 && move.fromX === x));
    const edge = arena([me({ shells: { stoss: 1 } }), foe('Berta', 0.6, {}, { hp: 200 })], {}, (state, data) => {
        for (let i = 352; i < N; i += 1) data.terrain.columns[i] = [480, 500, ROCK, 500, H, BEDROCK];
        for (let i = 0; i < 352; i += 1) data.terrain.columns[i] = [TOP, 500, ROCK, 500, H, BEDROCK];
    });
    const fallen = hit(edge, 'stoss', 1);
    assert.ok(lost(fallen, 1, ['sturz']) > 10, fallen.text);
    assert.ok(edge.view().tanks[1].y > 440);
    assert.equal(edge.view().tally.falls, 1);
});

test('jedes Geschoss lässt sich verschiessen, Vorrat zählt herunter', () => {
    for (const shell of SHELLS) {
        const battle = arena([me({ shells: { [shell.id]: 1 } }), foe('Berta', 0.6)]);
        const report = shot(battle, shell.id, 50, 60);
        assert.ok(report.bursts.length > 0 && report.text.length > 10, shell.id);
        assert.equal(battle.view().tanks[0].stock[shell.id], 0, shell.id);
        assert.deepEqual(battle.view().tally.shellsUsed, { [shell.id]: 1 });
        assert.ok(restoreBattle(battle.serialize()), shell.id);
    }
});

test('Notladung: ohne Munition kommt jede zweite Runde ein Standardgeschoss', () => {
    const battle = arena([me({ shells: { standard: 1 } }), foe('Berta', 0.9)]);
    const shots = [];
    for (let round = 1; round <= 7; round += 1) {
        const tank = battle.view().tanks[0];
        shots.push(tank.stock.standard);
        assert.equal(tank.shot.ready, tank.stock.standard > 0);
        if (tank.shot.ready) shot(battle, 'standard', 80, 30);
        const reports = around(battle);
        assert.equal(reports.some(report => report.text.includes('Anna wartet auf Munition.')), round % 2 === 0, 'Runde ' + round);
        assert.ok(restoreBattle(battle.serialize()));
    }
    assert.deepEqual(shots, [1, 1, 0, 1, 0, 1, 0]);
    assert.equal(arena([me(), foe('Berta', 0.9)]).view().tanks[0].stock.standard, -1);
});

test('Nebenwaffe: eigener Vorrat, eigene Punkte, Grenze der Stärke', () => {
    const weapon = { id: 'flammenwerfer', name: 'Flammenwerfer', direct: 6, blast: 5, radius: 40, crater: 0, burst: 'brand', accuracy: 1, stock: 2, ap: 1, maxPower: 50, effect: { kind: 'brand', amount: 5, turns: 2 } };
    const battle = arena([me({}, { ap: 5, weapon: weapon }), foe('Berta', 0.3, {}, { hp: 200 })]);
    ok(battle.charge(90));
    ok(battle.load('neben'));
    assert.deepEqual([battle.view().tanks[0].power, battle.view().tanks[0].maxPower], [50, 50]);
    no(battle.charge(51), 'staerke');
    const report = hit(battle, 'neben', 1);
    assert.equal(report.ammo, 'neben');
    let tank = battle.view().tanks[0];
    assert.deepEqual([tank.ap, tank.stock.neben, tank.weapon.left, tank.weapon.ready], [4, 1, 1, false]);
    no(battle.fire(battle.view().turn), 'geschossen');
    shot(battle, 'standard', 60, 40);
    tank = battle.view().tanks[0];
    assert.equal(tank.ap, 2);
    assert.deepEqual([battle.view().tally.weaponShots, battle.view().tally.shellsUsed.standard, battle.view().tally.shots], [1, 1, 2]);
});

// ---------------------------------------------------------------------------
// Abilities
// ---------------------------------------------------------------------------

function armed(ability, other, more) {
    const kit = Object.assign({ name: ability.kind, stock: 2, ap: 1 }, ability);
    return arena([me(Object.assign({ shells: { spreng: 2, brand: 1, emp: 1 } }, more), { ap: 5, spread: 1, abilities: [kit] }), foe('Berta', 0.6, { shells: { emp: 2, brand: 2 } }, Object.assign({ hp: 200 }, other))]);
}

test('Fähigkeiten: Vorrat, Punkte, einmal je Zug', () => {
    const battle = armed({ kind: 'nebel', radius: 70, turns: 1 });
    ok(battle.useAbility('nebel'));
    const view = battle.view(), entry = view.tanks[0].abilities[0];
    assert.deepEqual([entry.left, entry.ready, view.tanks[0].ap, view.tanks[0].veiled, view.tanks[0].smoked], [1, false, 4, true, false]);
    assert.equal(view.tanks[0].spread, 1, 'der eigene Rauch stört nicht beim Zielen');
    assert.ok(entry.why.length > 5);
    no(battle.useAbility('nebel'), 'einmal');
    skip(battle);
    assert.equal(battle.view().tanks[1].spread, 9, 'der Gegner sieht schlecht');
    skip(battle);
    assert.equal(battle.view().tanks[0].veiled, false, 'er hält einen gegnerischen Zug');
    ok(battle.useAbility('nebel'));
    around(battle);
    no(battle.useAbility('nebel'), 'leer');
    assert.equal(battle.view().tally.abilities, 2);
});

test('Reparatur, Treibstoff, Überladen', () => {
    const repair = armed({ kind: 'reparatur', amount: 28, ap: 2 });
    no(repair.useAbility('reparatur'), 'voll');
    const hurtOne = altered(repair, state => { state.units[0].hp = 90; });
    ok(hurtOne.useAbility('reparatur'));
    assert.deepEqual([hurtOne.view().tanks[0].hp, hurtOne.view().tanks[0].ap], [100, 3]);

    const fuel = armed({ kind: 'treibstoff', amount: 120, reach: 60 });
    ok(fuel.useAbility('treibstoff'));
    assert.deepEqual([fuel.view().tanks[0].fuel, fuel.view().tanks[0].maxFuel, fuel.view().tanks[0].reachLeft], [420, 420, 60]);
    const lastPoint = altered(armed({ kind: 'treibstoff', amount: 120, reach: 60 }), state => { state.ap = 1; });
    ok(lastPoint.useAbility('treibstoff'));
    assert.equal(lastPoint.view().active, 0, 'die geschenkte Strecke verfällt nicht');
    ok(lastPoint.drive(270));

    const extra = armed({ kind: 'ueberladen', amount: 3 });
    ok(extra.useAbility('ueberladen'));
    assert.equal(extra.view().tanks[0].ap, 7);
    shot(extra, 'standard', 60, 50);
    assert.deepEqual([extra.view().tanks[0].ap, extra.view().tanks[0].shot.ready], [5, true], 'die Kanone darf noch einmal');
    assert.notEqual(restoreBattle(extra.serialize()), null);
    shot(extra, 'standard', 60, 50);
    assert.equal(extra.view().tanks[0].shot.ready, false);
    assert.notEqual(restoreBattle(extra.serialize()), null, 'zwei Schüsse in einem Zug sind ein gültiger Spielstand');
    no(extra.fire(extra.view().turn), 'geschossen');
    assert.equal(restoreBattle(forged(extra, state => { state.used = []; })), null, 'ohne Batterie nur einer');
});

test('Schild und Abfangladung mindern Treffer', () => {
    const under = kind => {
        const battle = armed({ kind: kind, amount: 0.5 });
        ok(battle.useAbility(kind));
        no(battle.useAbility(kind), 'einmal');
        skip(battle);
        return { battle: battle, report: hit(battle, 'standard', 0, 135) };
    };
    const shield = under('schild');
    assert.equal(lost(shield.report, 0, ['direkt']), 15);
    skip(shield.battle);
    assert.equal(shield.battle.view().tanks[0].shield, false, 'bis zum nächsten eigenen Zug');
    const guard = under('abfangen');
    assert.equal(lost(guard.report, 0, ['direkt']), 15);
    assert.equal(guard.battle.view().tanks[0].guard, false, 'einmal verbraucht');
});

test('Zielhilfe und Drohne', () => {
    const aid = armed({ kind: 'zielhilfe', preview: 0.6 });
    ok(aid.useAbility('zielhilfe'));
    assert.deepEqual([aid.view().tanks[0].spread, aid.view().tanks[0].preview, aid.view().tanks[0].aid], [0, 0.6, true]);
    shot(aid, 'standard', 60, 50);
    assert.deepEqual([aid.view().tanks[0].spread, aid.view().tanks[0].aid], [1, false]);
    const scout = armed({ kind: 'drohne' });
    ok(scout.aim(60));
    ok(scout.charge(60));
    const short = scout.preview();
    ok(scout.useAbility('drohne'));
    const long = scout.preview();
    assert.ok(long.length > 2 * short.length && long[long.length - 1] > TOP - 45, 'bis zum Einschlag');
    around(scout);
    assert.equal(scout.preview().length < long.length, true, 'nur diesen Zug');
});

test('Löschen und Nachladen', () => {
    const wet = armed({ kind: 'loeschen' });
    no(wet.useAbility('loeschen'), 'heil');
    skip(wet);
    hit(wet, 'brand', 0, 135);
    skip(wet);
    assert.ok(wet.view().tanks[0].burning > 0);
    ok(wet.useAbility('loeschen'));
    assert.equal(wet.view().tanks[0].burning, 0);
    const store = armed({ kind: 'nachladen', amount: 1 });
    no(store.useAbility('nachladen'), 'nichts');
    shot(store, 'spreng', 80, 60);
    assert.equal(store.view().tanks[0].stock.spreng, 1);
    ok(store.useAbility('nachladen'));
    assert.equal(store.view().tanks[0].stock.spreng, 2);
});

test('Verlegung und Wall', () => {
    const away = armed({ kind: 'verlegung', distance: 120 });
    const x = away.view().tanks[0].x;
    ok(away.useAbility('verlegung'));
    const tanks = away.view().tanks;
    assert.ok(Math.abs(tanks[0].x - x) >= 120 && Math.abs(tanks[0].x - tanks[1].x) >= 150);
    const wall = armed({ kind: 'verstaerkung', width: 16, height: 42, distance: 58 });
    ok(wall.aim(130));
    ok(wall.useAbility('verstaerkung'));
    const at = wall.view().tanks[0].x - 58;
    assert.equal(wall.terrain().columns[Math.floor(at / 2)][0][0], TOP - 42, 'auf der Seite des Rohrs');
});

// ---------------------------------------------------------------------------
// Buildings, bosses, waves
// ---------------------------------------------------------------------------

test('Bauten: feste Stellung, Geschützturm schiesst, ohne Boden stürzen sie', () => {
    const battle = arena([me({ shells: { gelaende: 3 } }), build(1, 'geschuetzturm', 'Turm', 0.6, { brain: { level: 'veteran', style: 'stationaer' } }, { ap: 2, hp: 300 })]);
    skip(battle);
    no(battle.drive(700), 'fest');
    assert.equal(battle.forecast(700), null);
    assert.ok(lost(hit(battle, 'standard', 0, 135), 0) > 0);
    assert.equal(battle.view().active, 0, 'nach dem Schuss ist der Turm fertig');
    const y = battle.view().tanks[1].y;
    let report = null;
    for (let n = 0; n < 3; n += 1) {
        report = hit(battle, 'gelaende', 1);
        if (lost(report, 1, ['sturz']) > 0) break;
        around(battle);
    }
    assert.ok(battle.view().tanks[1].y > y && lost(report, 1, ['sturz']) > 0, 'der Turm sackt ab');
});

function versus(rules, phases, more, extraUnits) {
    const boss = { rules: rules, phases: phases || [] };
    return arena([me({ shells: { brand: 9, emp: 9, spreng: 9 } }, { ap: 4 }),
        foe('Koloss', 0.6, Object.assign({ boss: boss }, more), { hp: 400, size: 1.3 })].concat(extraUnits || []), { goal: { kind: 'boss' }, turnLimit: 40 });
}

test('Boss: Bugplatte, Schwäche, Takt, Speisung, Kruste, Sturz', () => {
    const plain = lost(hit(versus([]), 'standard', 1), 1, ['direkt']);
    assert.equal(plain, 30);
    const front = { kind: 'front', factor: 0.4, steep: 55, text: 'Bug' };
    assert.equal(lost(hit(versus([front]), 'standard', 1, 40), 1, ['direkt']), 12, 'flach');
    assert.equal(lost(hit(versus([front]), 'standard', 1, 72), 1, ['direkt']), 30, 'steil');

    const weak = versus([{ kind: 'anfaellig', shells: ['brand'], factor: 2, text: 'Holz' }]);
    assert.equal(lost(hit(weak, 'brand', 1), 1, ['direkt']), 2 * shellById('brand').direct);
    assert.equal(lost(skip(weak), 1), 0);
    assert.equal(lost(skip(weak), 1, ['brand']), 2 * shellById('brand').effect.amount);

    const beat = versus([{ kind: 'takt', every: 3, open: 2, closed: 0.5, text: 'Klappen' }]);
    assert.equal(lost(hit(beat, 'standard', 1), 1, ['direkt']), 15);
    around(beat);
    around(beat);
    assert.equal(beat.view().tanks[1].boss.rules[0].open, true);
    assert.equal(lost(hit(beat, 'standard', 1), 1, ['direkt']), 60);

    const fed = versus([{ kind: 'speisung', build: 'generator', factor: 0.25, text: 'Strom' }], [], {}, [build(1, 'generator', 'Generator', 0.85, {}, { hp: 20 })]);
    assert.equal(lost(hit(fed, 'standard', 1), 1, ['direkt']), 8);
    around(fed);
    hit(fed, 'standard', 2);
    around(fed);
    assert.equal(fed.view().tanks[1].boss.rules[0].open, true);
    assert.equal(lost(hit(fed, 'standard', 1), 1, ['direkt']), 30);

    const crust = versus([{ kind: 'kruste', shells: ['emp'], factor: 0.5, turns: 2, text: 'Feld' }]);
    assert.equal(lost(hit(crust, 'standard', 1), 1, ['direkt']), 15);
    around(crust);
    assert.equal(lost(hit(crust, 'emp', 1), 1, ['direkt']), 0.5 * shellById('emp').direct);
    for (let n = 0; n < 2; n += 1) {
        around(crust);
        assert.equal(lost(hit(crust, 'standard', 1), 1, ['direkt']), 30, 'Runde ' + n);
    }
    around(crust);
    assert.equal(lost(hit(crust, 'standard', 1), 1, ['direkt']), 15, 'wieder geschlossen');

    const drop = rules => {
        const high = altered(versus(rules), state => { state.units[1].y = TOP - 40; });
        return lost(ok(high.drive(230)), 1, ['sturz']);
    };
    assert.equal(drop([]), 12);
    assert.equal(drop([{ kind: 'sturz', factor: 3, text: 'Hoch' }]), 36);
});

test('Boss: Abschnitte geben Punkte und rufen Wellen, je einmal und angekündigt', () => {
    const phases = [{ at: 0.95, ap: 1, wave: true, text: 'Er ruft die Garde.' }];
    const battle = versus([], phases, {}, [foe('Garde', 0.95, { wave: 1 })]);
    assert.equal(battle.view().next.inRounds, 0);
    assert.equal(battle.view().tanks[2].incoming, true);
    const report = hit(battle, 'standard', 1);
    assert.ok(report.text.includes('Er ruft die Garde.') && report.text.includes('Garde trifft zu Beginn der nächsten Runde ein.'), report.text);
    assert.deepEqual([battle.view().tanks[1].maxAp, battle.view().tanks[1].boss.phase, battle.view().next.inRounds], [4, 1, 1]);
    const last = around(battle).pop();
    assert.deepEqual(last.arrived, [2]);
    const view = battle.view();
    assert.equal(view.tanks[2].incoming, false);
    assert.ok(Math.abs(view.tanks[2].x - view.tanks[0].x) >= 300);
    assert.equal(view.next, null);
});

test('Wellen: nach dem Sieg über die vorige oder nach Runden, nie ohne Vorwarnung', () => {
    const units = [me({}, { force: 9 }), foe('Berta', 0.6), foe('Carl', 0.9, { wave: 1 }), foe('Dora', 0.9, { wave: 2 })];
    const battle = arena(units, { goal: { kind: 'vernichten' } });
    let report = hit(battle, 'standard', 1);
    assert.equal(battle.view().tanks[1].alive, false);
    assert.equal(battle.view().phase, 'zug', 'die Wellen fehlen noch');
    if (battle.view().round === 1) report = skip(battle);
    assert.equal(report.arrived.length + battle.view().round > 1, true);
    while (battle.view().tanks[2].incoming) skip(battle);
    assert.equal(battle.view().goal.now, 1);
    assert.equal(battle.view().goal.need, 3);

    const timed = arena([me(), foe('Berta', 0.6), foe('Carl', 0.9, { wave: 1 })], { goal: { kind: 'ueberleben', rounds: 9, waveEvery: 2 } });
    assert.equal(timed.view().next.inRounds, 2);
    around(timed);
    assert.equal(timed.view().tanks[2].incoming, true);
    assert.equal(timed.view().next.inRounds, 1);
    const last = around(timed).pop();
    assert.deepEqual([timed.view().round, timed.view().tanks[2].incoming, last.arrived.join()], [3, false, '2']);
});

test('Wellen: angekündigt wird nur, wer vor dem Ende der Frist noch kommt', () => {
    const goal = { kind: 'ueberleben', rounds: 4, waveEvery: 4 };
    const battle = arena([me(), foe('Berta', 0.6), foe('Carl', 0.9, { wave: 1 })], { goal: goal });
    let told = '';
    while (battle.view().phase === 'zug') {
        assert.equal(battle.view().next, null, 'Runde ' + battle.view().round);
        told += around(battle).map(report => report.text).join(' ');
    }
    assert.equal(battle.view().result.won, true);
    assert.ok(!told.includes('Carl'));
    assert.equal(arena([me(), foe('Berta', 0.6), foe('Carl', 0.9, { wave: 1 })], { goal: Object.assign({}, goal, { rounds: 5 }) }).view().next.inRounds, 4);
});

// ---------------------------------------------------------------------------
// Objectives
// ---------------------------------------------------------------------------

test('vernichten: Bauten ohne Rohr zählen nicht, Abrechnung stimmt', () => {
    const battle = arena([me({}, { force: 9 }), foe('Berta', 0.6), build(1, 'depot', 'Depot', 0.85)], { extras: [{ id: 'a', kind: 'zuege', value: 1 }, { id: 'b', kind: 'bauten', value: 1 }] });
    hit(battle, 'standard', 1);
    const view = battle.view();
    assert.deepEqual([view.phase, view.result.won, view.result.reason, view.goal.done], ['ende', true, 'vernichten', true]);
    assert.deepEqual([view.tally.turns, view.tally.shots, view.tally.hits, view.tally.direct, view.tally.damage, view.tally.kills.join()], [1, 1, 1, 1, 100, 'berta']);
    assert.deepEqual(view.tally.extras, [true, false]);
    assert.deepEqual(view.extras.map(extra => extra.state), ['erfuellt', 'verfehlt']);
    assert.deepEqual([view.tally.fighters, view.tally.builds, view.tally.shellHits], [1, 0, { standard: 1 }]);
    for (const act of [() => battle.aim(40), () => battle.fire(view.turn), () => battle.drive(300), () => battle.endTurn(view.turn), () => battle.giveUp(), () => battle.useAbility('schild')]) no(act(), 'phase');
    assert.equal(battle.preview().length, 0);
    assert.equal(battle.summary(), 'Gefecht gewonnen');
});

test('Zusatzziel gegner: Auch wer in der Lava bleibt, zählt, aber nicht als eigener Abschuss', () => {
    const battle = arena([me({}, { hp: 400 }), foe('Berta', 0.6, {}, { hp: 10 }), build(1, 'depot', 'Depot', 0.85, {}, { hp: 5 })],
        { extras: [{ id: 'a', kind: 'gegner', value: 1 }, { id: 'b', kind: 'bauten', value: 1 }] }, state => { state.hazard = { kind: 'lava', level: 380, damage: 40 }; });
    hit(battle, 'standard', 2, 60);
    while (battle.view().phase === 'zug') skip(battle);
    const tally = battle.view().tally;
    assert.deepEqual([battle.view().result.won, tally.kills.join(), tally.fighters, tally.builds], [true, 'depot', 1, 1]);
    assert.deepEqual(tally.extras, [true, true]);
});

test('durchhalten mit kills: Warten allein gewinnt nicht, ein eigener Abschuss schon', () => {
    const goal = { kind: 'ueberleben', rounds: 2, kills: 1 }, field = change => arena([me(), foe('Berta', 0.6, {}, { hp: 10 }), foe('Carl', 0.9)], { goal: goal, turnLimit: 4 }, change);

    // Deadline passed, nobody defeated: play continues, also after loading, and ends at the round limit.
    const idle = field();
    assert.deepEqual(idle.view().goal.kills, { now: 0, need: 1, text: 'Besiege mindestens einen Gegner.' });
    assert.equal(idle.view().goal.text, 'Halte 2 Runden durch und besiege mindestens einen Gegner.');
    around(idle);
    const told = around(idle).map(report => report.text).join(' ');
    assert.ok(told.includes('2 Runden sind geschafft. Besiege jetzt noch einen Gegner.'), told);
    assert.deepEqual([idle.view().phase, idle.view().round, idle.view().goal.now, idle.view().goal.text], ['zug', 3, 2, 'Besiege jetzt noch einen Gegner.']);
    const loaded = restoreBattle(idle.serialize());
    assert.deepEqual(loaded.view(), idle.view());
    const again = around(idle).map(report => report.text).join(' ');
    assert.ok(!again.includes('geschafft'), 'nur einmal gesagt');
    around(idle);
    assert.deepEqual([idle.view().result.won, idle.view().result.reason], [false, 'runden']);

    // After the deadline, a kill decides immediately.
    hit(loaded, 'standard', 1);
    assert.deepEqual([loaded.view().result.won, loaded.view().result.reason, loaded.view().tanks[2].alive], [true, 'ueberleben', true]);

    // Before that, the deadline keeps counting.
    const early = field();
    hit(early, 'standard', 1);
    assert.deepEqual([early.view().phase, early.view().goal.kills.now, early.view().goal.text], ['zug', 1, 'Halte 2 Runden durch oder besiege alle Gegner.']);
    around(early);
    around(early);
    assert.deepEqual([early.view().result.won, early.view().round], [true, 3]);

    // Anyone who falls through someone else does not count.
    const burnt = field(state => { Object.assign(state.units[1], { hp: 2, burn: { left: 1, amount: 9, by: 2 } }); });
    around(burnt);
    around(burnt);
    assert.deepEqual([burnt.view().tanks[1].alive, burnt.view().phase, burnt.view().goal.kills.now], [false, 'zug', 0]);

    // Buildings without a barrel do not count as enemies.
    const shed = arena([me(), foe('Berta', 0.6), build(1, 'depot', 'Depot', 0.85, {}, { hp: 5 })], { goal: goal });
    hit(shed, 'standard', 2, 60);
    assert.deepEqual([shed.view().tally.kills.length, shed.view().goal.kills.now], [1, 0]);

    // Defend: same rule, the building must still stand afterwards.
    const guard = arena([me(), build(0, 'basis', 'Basis', 0.05, { article: 'die' }), foe('Berta', 0.6, {}, { hp: 10 }), foe('Carl', 0.9)], { goal: { kind: 'verteidigen', rounds: 1, kills: 1 } });
    assert.equal(guard.view().goal.text, 'Schütze die Basis 1 Runde lang und besiege mindestens einen Gegner.');
    around(guard);
    assert.equal(guard.view().goal.text, 'Schütze die Basis weiter und besiege noch einen Gegner.');
    hit(guard, 'standard', 2);
    assert.equal(guard.view().result.won, true);
});

test('kills im Ziel: nur für durchhalten und verteidigen, höchstens so viele wie Gegner', () => {
    const units = [me(), foe('Berta', 0.6), foe('Carl', 0.9, { wave: 1 }), build(1, 'depot', 'Depot', 0.75)];
    const fault = goal => checkSetup(setupOf(units, { goal: goal }));
    assert.equal(fault({ kind: 'ueberleben', rounds: 3, kills: 2 }), '');
    assert.equal(fault({ kind: 'ueberleben', rounds: 3 }), '');
    for (const kills of [0, 3, 1.5, '1', null]) assert.ok(fault({ kind: 'ueberleben', rounds: 3, kills: kills }) !== '', String(kills));
    assert.ok(fault({ kind: 'vernichten', kills: 1 }) !== '');
});

test('überleben, verteidigen, zerstören, Rundengrenze, Abbruch', () => {
    const survive = arena([me(), foe('Berta', 0.6)], { goal: { kind: 'ueberleben', rounds: 2 }, turnLimit: 2 });
    around(survive);
    assert.equal(survive.view().goal.now, 1);
    around(survive);
    assert.deepEqual([survive.view().result.won, survive.view().result.reason, survive.view().round], [true, 'ueberleben', 2]);

    const guard = () => arena([me(), build(0, 'basis', 'Basis', 0.05, {}, { hp: 5 }), foe('Berta', 0.6)], { goal: { kind: 'verteidigen', rounds: 3 }, extras: [{ id: 'a', kind: 'bauwerk', value: 100 }] });
    const fallen = guard();
    skip(fallen);
    hit(fallen, 'standard', 1, 125);
    assert.deepEqual([fallen.view().result.won, fallen.view().result.reason], [false, 'bauwerk']);
    assert.ok(fallen.view().result.text.includes('Basis'));
    const held = guard();
    for (let n = 0; n < 3; n += 1) around(held);
    assert.equal(held.view().result.won, true);
    assert.deepEqual([held.view().tally.baseHp, held.view().tally.baseMax, held.view().tally.extras[0]], [5, 5, true]);

    const destroy = arena([me(), foe('Berta', 0.5), build(1, 'funkmast', 'Mast Nord', 0.7, {}, { hp: 10 }), build(1, 'depot', 'Depot', 0.85)], { goal: { kind: 'zerstoeren', targets: [2] } });
    assert.equal(destroy.view().goal.text, 'Zerstöre Mast Nord.');
    hit(destroy, 'standard', 2, 60);
    assert.deepEqual([destroy.view().result.won, destroy.view().result.reason], [true, 'zerstoeren']);

    const late = arena([me(), foe('Berta', 0.6)], { turnLimit: 1 });
    assert.equal(late.view().roundsLeft, 0);
    around(late);
    assert.deepEqual([late.view().result.won, late.view().result.reason], [false, 'runden']);

    const quit = arena([me(), foe('Berta', 0.6)]);
    shot(quit, 'standard', 60, 40);
    ok(quit.giveUp());
    assert.deepEqual([quit.view().result.won, quit.view().result.reason, quit.view().tally.shellsUsed.standard, quit.view().tally.turns], [false, 'aufgabe', 1, 1]);
});

test('Sätze beugen Namen mit Artikel', () => {
    const battle = arena([me({ shells: { stoss: 1, emp: 1 } }), foe('Der Torwart', 0.6, {}, { hp: 300 }), foe('Die Eule', 0.9, { wave: 1 })]);
    assert.equal(battle.view().goal.text, 'Besiege alle 2 Gegner.');
    assert.ok(battle.view().next.text.startsWith('Die Eule trifft ein'));
    assert.ok(hit(battle, 'stoss', 1).text.includes('Der Stoss schiebt den Torwart '));
    around(battle);
    assert.ok(hit(battle, 'emp', 1).text.includes('EMP stört den Torwart: '));
    skip(battle);
    assert.ok(battle.summary().endsWith(', der Torwart am Zug'));
    assert.ok(hit(battle, 'standard', 0, 135).text.startsWith('Volltreffer vom Torwart. Anna verliert '));
});

test('Niederlage geht vor: fällt der eigene Panzer im selben Schuss, ist verloren', () => {
    const battle = arena([me({ place: 0.3, hp: 1 }), foe('Berta', 0.37, {}, { hp: 1 })]);
    let done = false;
    for (let angle = 0; angle <= 60 && !done; angle += 5) {
        const probe = restoreBattle(battle.serialize()), report = shot(probe, 'standard', angle, 10);
        if (!(lost(report, 0) > 0 && lost(report, 1) > 0)) continue;
        assert.deepEqual([probe.view().result.won, probe.view().result.reason], [false, 'panzer']);
        done = true;
    }
    assert.ok(done, 'ein Schuss trifft beide');
});

test('Zusatzziele: jede Art hat einen Satz, Grenzen und Marken schalten richtig', () => {
    for (const kind of EXTRA_KINDS) {
        const value = kind === 'geschosse' ? ['standard', 'brand'] : 2, text = extraText(kind, value);
        assert.ok(/^[A-ZÄÖÜ].*\.$/.test(text) && !text.includes('undefined'), kind + ': ' + text);
    }
    const goals = [{ kind: 'schaden', value: 0 }, { kind: 'geschosse', value: ['standard'] }, { kind: 'eigentreffer' }, { kind: 'strecke', value: 50 }, { kind: 'volltreffer', value: 1 }, { kind: 'wucht', value: 30 }];
    const start = () => arena([me({ shells: { spreng: 3 } }, { ap: 5 }), foe('Berta', 0.6, {}, { hp: 300 })], { extras: goals.map((goal, i) => Object.assign({ id: 'x' + i }, goal)) });
    const states = battle => battle.view().extras.map(extra => extra.state.slice(0, 3)).join(' ');
    const battle = start();
    assert.equal(states(battle), 'off off off off off off');
    hit(battle, 'standard', 1);
    assert.equal(states(battle), 'off off off off erf erf');
    ok(battle.drive(280));
    skip(battle);
    hit(battle, 'standard', 0, 135);
    skip(battle);
    shot(battle, 'spreng', 90, 12);
    assert.equal(states(battle), 'ver ver ver ver erf erf');
    const group = arena([me({ shells: { spreng: 1 } }), foe('Berta', 0.55), foe('Carl', 0.62)], { extras: [{ id: 'g', kind: 'gruppe', value: 2 }, { id: 'q', kind: 'quote', value: 50 }, { id: 'l', kind: 'leben', value: 50 }] });
    hit(group, 'spreng', 1, 45, report => lost(report, 1) > 0 && lost(report, 2) > 0);
    assert.equal(states(group), 'erf off off');
});

test('Zusatzziel zuege: verfehlt ab dem ersten Zug, der zu viel ist', () => {
    const battle = arena([me(), foe('Berta', 0.6)], { extras: [{ id: 'a', kind: 'zuege', value: 2 }] });
    const states = [];
    for (let n = 0; n < 3; n += 1) {
        states.push(battle.view().extras[0].state, restoreBattle(battle.serialize()).view().extras[0].state);
        skip(battle);
        states.push(battle.view().extras[0].state);
        skip(battle);
    }
    assert.deepEqual(states, ['offen', 'offen', 'offen', 'offen', 'offen', 'offen', 'verfehlt', 'verfehlt', 'verfehlt']);
    const last = arena([me({}, { force: 9 }), foe('Berta', 0.6)], { extras: [{ id: 'a', kind: 'zuege', value: 2 }] });
    around(last);
    hit(last, 'standard', 1);
    assert.deepEqual([last.view().tally.turns, last.view().extras[0].state], [2, 'erfuellt']);
});

// ---------------------------------------------------------------------------
// Weather, land
// ---------------------------------------------------------------------------

test('Wind: Text und Gefecht nennen dieselben Grenzen, in jedem Land', () => {
    for (const land of LANDS) for (const weather of WEATHERS) {
        const name = weather.id + ' ' + land.id, range = windRange(weather.id, land.id), text = weatherText(weather.id, land.id);
        assert.ok(text.startsWith(range.most === 0 ? 'Windstill' : range.least > 0 ? 'Wind ' + range.least + ' bis ' + range.most : 'Wind bis ' + range.most), name + ': ' + text);
        assert.ok(range.most === 0 || !weather.steady || range.least >= Math.floor(range.most / 2), name);
        let low = 99, high = 0;
        for (let seed = 1; seed <= 4; seed += 1) {
            const battle = createBattle(setupOf([me(), foe('Berta', 0.8)], { land: land.id, weather: weather.id }), seed);
            assert.equal(battle.view().weather.text, text);
            const side = Math.sign(battle.view().wind);
            for (let n = 0; n < 8; n += 1) {
                const wind = battle.view().wind;
                low = Math.min(low, Math.abs(wind));
                high = Math.max(high, Math.abs(wind));
                if (range.least > 0) assert.equal(Math.sign(wind), side, name + ': Der Wind dreht nicht');
                around(battle);
                if (battle.view().phase !== 'zug') break;
            }
        }
        assert.ok(low >= range.least && high <= range.most, name + ': ' + low + ' bis ' + high);
    }
});

test('Halt: Steigfähigkeit hilft auch auf glattem Boden', () => {
    assert.equal(gripFor('klar', 'arktis', 34), landById('arktis').grip);
    assert.equal(gripFor('klar', 'arktis', 25), landById('arktis').grip, 'wer schlecht steigt, rutscht nicht eher');
    assert.equal(gripFor('klar', 'arktis', 44), landById('arktis').grip + 5);
    // Ramp of about 24 degrees: too steep for ice, but not for ice claws
    const ramp = (state, data) => {
        for (let i = 130; i < N; i += 1) {
            const top = Math.max(TOP - 90, Math.round(TOP - 0.89 * (i - 130)));
            data.terrain.columns[i] = [top, 500, SOIL, 500, H, BEDROCK];
        }
    };
    const climbTo = climb => {
        const battle = arena([me({}, { climb: climb, ap: 6 }), foe('Berta', 0.9)], { land: 'arktis' }, (state, data) => { ramp(state, data); state.units[1].y = TOP - 90; });
        const plan = battle.forecast(330);
        ok(battle.drive(330));
        assert.equal(battle.view().tanks[0].x, plan.x, 'die Vorhersage stimmt');
        return plan.x;
    };
    assert.ok(climbTo(34) < 290, 'ohne Krallen kein Durchkommen: ' + climbTo(34));
    assert.equal(climbTo(43), 330);
});

test('Wetter: Texte, höchstens drei Wirkungen, jede Angabe wirkt', () => {
    for (const weather of WEATHERS) {
        const effects = ['spread', 'preview', 'grip', 'reach'].filter(key => weather[key] !== 1).length + (weather.wind > 5 ? 1 : 0);
        assert.ok(effects <= 3, weather.id);
        assert.ok(weatherText(weather.id, 'huegel').endsWith('.'), weather.id);
        const battle = createBattle(setupOf([me({}, { spread: 1, reach: 100 }), foe('Berta', 0.8)], { weather: weather.id }), 3);
        const tank = battle.view().tanks[0];
        assert.equal(tank.spread, weather.spread, weather.id);
        assert.equal(tank.preview, 0.3 * weather.preview, weather.id);
        assert.equal(tank.reach, Math.round(100 * weather.reach), weather.id);
        let most = 0;
        for (let n = 0; n < 12; n += 1) {
            most = Math.max(most, Math.abs(battle.view().wind));
            around(battle);
        }
        assert.ok(most <= weather.wind, weather.id);
        if (weather.wind > 5) assert.ok(most >= 3, weather.id + ' ' + most);
    }
});

test('Gefahr am Zugende, Widerstand mindert sie', () => {
    const units = [me({ place: 0.2 }, { resist: 0.5 }), foe('Berta', 0.8)];
    const battle = altered(createBattle(setupOf(units, { land: 'vulkan' }), 2), state => { state.hazard.level = state.units[0].y - 30; });
    const danger = battle.view().tanks[0].danger;
    assert.equal(danger, 7);
    const report = skip(battle);
    assert.equal(lost(report, 0, ['gefahr']), danger);
    assert.ok(report.text.includes('in der Lava'));
});

// ---------------------------------------------------------------------------
// Saving, view, endurance run
// ---------------------------------------------------------------------------

/** A mixed battle with all ingredients. */
function rich(seed) {
    const r = random(hash(seed, 17, 3)), lands = LANDS.map(land => land.id), goals = ['vernichten', 'boss', 'ueberleben', 'verteidigen', 'zerstoeren'];
    const all = {};
    for (const shell of SHELLS) if (shell.id !== 'standard') all[shell.id] = 2;
    const kit = [
        { kind: 'reparatur', amount: 20 }, { kind: 'schild', amount: 0.5 }, { kind: 'treibstoff', amount: 60, reach: 60 }, { kind: 'verlegung', distance: 120 },
        { kind: 'verstaerkung', width: 16, height: 42, distance: 58 }, { kind: 'zielhilfe', preview: 0.6 }, { kind: 'loeschen' }, { kind: 'nachladen', amount: 1 },
        { kind: 'drohne' }, { kind: 'nebel', radius: 70, turns: 1 }, { kind: 'abfangen', amount: 0.6 }, { kind: 'ueberladen', amount: 2 }
    ].map(entry => Object.assign({ name: entry.kind, stock: 2, ap: 1 }, entry));
    const some = n => kit.filter((entry, i) => i % 3 === n);
    const weapon = { id: 'mg', name: 'MG', direct: 7, blast: 0, radius: 6, crater: 3, burst: 'klein', accuracy: 0.8, stock: 8, ap: 1, maxPower: 100, effect: null };
    const boss = {
        rules: [{ kind: 'kruste', shells: ['emp', 'brand'], factor: 0.6, turns: 2, text: 'Kruste' }, { kind: 'front', factor: 0.6, steep: 45, text: 'Bug' }],
        phases: [{ at: 0.66, ap: 1, wave: true, text: 'Verstärkung rückt an.' }, { at: 0.33, ap: 1, wave: true, text: 'Der letzte Abschnitt.' }]
    };
    const goal = { kind: goals[seed % 5] };
    if (goal.kind === 'ueberleben' || goal.kind === 'verteidigen') goal.rounds = 7;
    if (r() < 0.4) goal.waveEvery = 3;
    const units = [
        me({ shells: all }, { ap: 5, spread: 1, hp: 160, armor: 0.1, resist: 0.2, weapon: weapon, abilities: kit }), build(0, 'basis', 'Basis', 0.05, {}, { hp: 90 }),
        foe('Koloss', 0.85, { boss: boss, shells: all }, { hp: 160, size: 1.3, spread: 1, abilities: some(0) }),
        foe('Berta', 0.55, { shells: all }, { spread: 2, ap: 4, abilities: some(1) }), foe('Carl', 0.68, { shells: all }, { spread: 1, abilities: some(2), weapon: weapon }),
        build(1, 'generator', 'Generator', 0.95, {}, { hp: 40 }), foe('Dora', 0.95, { wave: 1 }, { hp: 50 }), foe('Emil', 0.9, { wave: 2 }, { hp: 50 })
    ];
    const extras = EXTRA_KINDS.filter((kind, i) => i % 5 === seed % 5).map((kind, i) => ({ id: 'x' + i, kind: kind, value: kind === 'geschosse' ? ['standard'] : 2 }));
    return setupOf(units, { land: lands[seed % lands.length], weather: r.pick(WEATHERS).id, seedField: hash(seed, 1, 2), turnLimit: 12, goal: goal, extras: extras });
}

/** A random, mostly sensible step. */
function step(battle, r) {
    const view = battle.view(), tank = view.tanks[view.active], chance = r();
    if (chance < 0.2) return battle.drive(1080 * r());
    if (chance < 0.35 && tank.abilities.length > 0) return battle.useAbility(r.pick(tank.abilities).kind);
    if (chance < 0.4) return battle.endTurn(view.turn);
    const foes = view.tanks.filter(other => other.side !== tank.side && other.alive && !other.incoming);
    const at = foes.length > 0 ? r.pick(foes).x : 540, lift = r.int(35, 75), gap = Math.abs(at - tank.x);
    battle.load(r.pick(Object.keys(tank.stock)));
    battle.aim(at > tank.x ? lift : 180 - lift);
    battle.charge(Math.max(10, Math.min(100, Math.round(100 * Math.sqrt(gap * view.gravity / 1350 / Math.max(0.2, Math.sin(lift * Math.PI / 90))) + 6 * r() - 3))));
    const answer = battle.fire(view.turn);
    return answer.ok || r() < 0.6 ? answer : battle.endTurn(view.turn);
}

test('Dauerlauf: gültige Stände, gleiche Fortsetzung, jedes Gefecht endet', () => {
    const reasons = {};
    for (let seed = 0; seed < BATTLES; seed += 1) {
        let battle = createBattle(rich(seed), seed);
        assert.ok(battle, 'Gefecht ' + seed);
        const r = random(hash(seed, 5, 5));
        let n = 0;
        for (; n < 1500 && battle.view().phase === 'zug'; n += 1) {
            const answer = step(battle, r), view = battle.view();
            if (!answer.ok) {
                assert.ok(answer.message, 'Ablehnung mit Satz: ' + answer.reason);
                continue;
            }
            const report = answer.report;
            assert.ok(report.text.length > 5 && /[.]$/.test(report.text) && !/undefined|NaN|null|  /.test(report.text), report.text);
            for (const tank of view.tanks) {
                assert.ok(Number.isInteger(tank.x) && tank.y > -100 && tank.y < H && tank.hp >= 0 && tank.hp <= tank.maxHp && tank.ap >= 0 && tank.fuel >= 0, seed + ' ' + n + ' ' + tank.name);
            }
            for (const nr of report.arrived) {
                for (const tank of view.tanks) if (tank.side === 0 && !tank.box && tank.alive) assert.ok(Math.abs(tank.x - view.tanks[nr].x) >= 300, 'Welle zu nah');
            }
            assert.ok(validColumns(battle.terrain().columns));
            if (n % 7 !== 0) continue;
            const text = battle.serialize(), again = restoreBattle(text);
            assert.ok(again, 'Stand lesbar: ' + seed + ' ' + n);
            assert.equal(again.serialize(), text);
            assert.deepEqual(again.view(), view);
            const a = random(n), b = random(n);
            assert.deepEqual(step(again, a), step(restoreBattle(text), b));
            battle = restoreBattle(text);
        }
        assert.equal(battle.view().phase, 'ende', 'Gefecht ' + seed + ' endet');
        const result = battle.view().result;
        reasons[result.reason] = true;
        assert.ok(result.text.endsWith('.'));
        assert.ok(restoreBattle(battle.serialize()), 'auch das Ende ist lesbar');
    }
    assert.ok(Object.keys(reasons).length >= 2, Object.keys(reasons).join());
});

test('Spielstand: jede Beschädigung wird erkannt', () => {
    const battle = createBattle(rich(3), 3), r = random(9);
    for (let n = 0; n < 40; n += 1) step(battle, r);
    const text = battle.serialize();
    for (const raw of [undefined, null, 5, '', 'x', '{}', '[]', 'null', text.slice(0, -5), text.replace('"schema":1', '"schema":2')]) assert.equal(restoreBattle(raw), null);
    for (let n = 0; n < 60; n += 1) {
        const at = Math.floor(text.length * n / 60), other = text[at] === '7' ? '8' : '7';
        assert.equal(restoreBattle(text.slice(0, at) + other + text.slice(at + 1)), null, 'Zeichen ' + at);
    }
});

test('Spielstand: unmögliche Werte mit richtiger Prüfzahl', () => {
    const battle = createBattle(rich(1), 1);
    for (const change of [
        s => { s.phase = 'x'; }, s => { s.turn = 0; }, s => { s.round = 99; }, s => { s.active = 1; }, s => { s.active = 40; }, s => { s.ap = -1; },
        s => { s.wind = 11; }, s => { s.used = ['x']; }, s => { s.extra = 1; }, s => { delete s.left; }, s => { s.units.pop(); },
        s => { s.units[0].x = 1.5; }, s => { s.units[0].x = 0; }, s => { s.units[0].y = null; }, s => { s.units[0].hp = 9999; }, s => { s.units[0].hp = 0; },
        s => { s.units[0].alive = false; }, s => { s.units[0].ammo = 'kuchen'; }, s => { s.units[0].stock.spreng = 99; }, s => { s.units[0].stock.standard = 4; },
        s => { s.units[0].skills = []; }, s => { s.units[0].burn = { amount: 1 }; }, s => { s.units[0].lit = 3; }, s => { s.units[0].phase = 1; },
        s => { s.units[0].past = [1]; }, s => { s.units[0].power = 200; }, s => { s.units[6].here = true; }, s => { s.units[0].here = false; },
        s => { s.wave = 9; }, s => { s.tally.hits = 5; }, s => { s.tally.kills = [3]; }, s => { s.tally.shellsUsed = { x: 1 }; }, s => { s.tally.shellHits = { standard: 99 }; }, s => { s.tally.builds = 7; }, s => { s.log = [{}]; },
        s => { s.last = {}; }, s => { s.clouds = [{ x: 1 }]; }, s => { s.result = { won: true, reason: 'boss', text: '' }; }, s => { s.phase = 'ende'; },
        s => { s.decor = [{ kind: 'tanne', x: -5, y: 1, scale: 1 }]; }, (s, d) => { d.setup.land = 'x'; }, (s, d) => { d.setup.units[0].stats.ap = 'x'; },
        (s, d) => { d.origin = []; }, (s, d) => { d.terrain.columns[4] = []; }, (s, d) => { d.revision = 0; }, (s, d) => { d.mehr = 1; }
    ]) assert.equal(restoreBattle(forged(battle, change)), null, String(change));
});

test('Ansicht: eingefroren, gleiches Objekt bis zur nächsten Änderung', () => {
    const battle = createBattle(rich(4), 4), view = battle.view();
    assert.equal(battle.view(), view);
    assert.throws(() => { 'use strict'; view.tanks[0].hp = 1; });
    assert.throws(() => { 'use strict'; view.tanks[0].stats = 1; });
    ok(battle.aim(33));
    assert.notEqual(battle.view(), view);
    const terrain = battle.terrain();
    assert.equal(battle.terrain(), terrain);
    assert.ok(GOAL_KINDS.includes(view.goal.kind) && view.goal.text.endsWith('.'));
    assert.equal(SHOT_AP, 2);
});

test('Rechenzeit: eine Aktion samt Ansicht im Mittel weit unter 25 ms', () => {
    let time = 0, count = 0, slow = 0;
    for (let seed = 0; seed < 8; seed += 1) {
        const battle = createBattle(rich(seed), seed), r = random(seed);
        slow += slowness();
        for (let n = 0; n < 60 && battle.view().phase === 'zug'; n += 1) {
            const start = performance.now();
            step(battle, r);
            battle.view();
            battle.preview();
            battle.reachable();
            time += performance.now() - start;
            count += 1;
        }
    }
    const mean = time / count;
    assert.ok(mean < slow, 'im Mittel ' + mean.toFixed(2) + ' ms');
});
