// IRON WALL: tanks, arsenal, ballistics and match.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slowness } from './eisenwall-tempo.mjs';

const RULES = new URL('../../modules/ch.paperhub.panzerschlacht/rules/', import.meta.url);
const { createMatch, restoreMatch, readWish, COLORS, EMBLEMS, STARTER_HANDICAP } = await import(new URL('match.mjs', RULES));
const { TANKS, tankById, shapeOf, inShape, shapeDistance, poseAt, TANK_GAP, HULL_HALF } = await import(new URL('tanks.mjs', RULES));
const { AMMO, SKILLS, ammoById } = await import(new URL('arsenal.mjs', RULES));
const { makeWorld, shoot, previewPath, rawDamage } = await import(new URL('ballistics.mjs', RULES));
const { LANDS, landById } = await import(new URL('lands.mjs', RULES));
const { createTerrain, validColumns, W, H, N } = await import(new URL('terrain.mjs', RULES));
const { random, hash } = await import(new URL('det.mjs', RULES));

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

const SOIL = 1, ROCK = 2, WALL = 6, BEDROCK = 7;

/** Random matches in an endurance run. Thorough: set the environment variable EISENWALL_PARTIEN=3000. */
const GAMES = Number(process.env.EISENWALL_PARTIEN) || 400;

function flatColumns(top = 400, material = SOIL) {
    return Array.from({ length: N }, () => [[top, 500, material], [500, H, BEDROCK]]);
}

function flat(top, material, land = 'huegel') {
    return createTerrain(flatColumns(top, material), landById(land));
}

function checkOf(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return h >>> 0;
}

/** Changes the save and recalculates the checksum: this way only the content checks still apply. */
function forged(match, change) {
    const raw = JSON.parse(match.serialize());
    change(raw.data.state, raw.data);
    raw.check = checkOf(JSON.stringify(raw.data));
    return JSON.stringify(raw);
}

function flatten(columns) {
    return columns.map(column => [].concat(...column));
}

/** Match on level ground, undamaged tanks at x0 and x1, no wind; change modifies the save further. */
function arena(options = {}) {
    const wish = Object.assign({ names: ['Anna', 'Ben'], land: 'huegel', first: 0, wind: 0, rounds: 1 }, options.wish);
    const top = options.top || 400;
    const columns = options.columns || flatColumns(top, options.material);
    const xs = options.x || [200, 800];
    const payload = forged(createMatch(wish, options.seed || 7), (state, data) => {
        data.terrain.columns = flatten(columns);
        state.decor = [];
        state.tanks.forEach((tank, i) => Object.assign(tank, { x: xs[i], y: top, tilt: 0, hp: tankById(state.wish.tanks[i]).hp }));
        if (options.change) options.change(state);
    });
    const match = restoreMatch(payload);
    assert.ok(match, 'Teststand ist gültig');
    return match;
}

function shotAt(match, angle, power, ammo = 'standard') {
    assert.ok(match.aim(angle).ok);
    assert.ok(match.charge(power).ok);
    assert.ok(match.load(ammo).ok);
    const answer = match.fire(match.view().turn);
    assert.equal(answer.ok, true, answer.message);
    return answer.report;
}

/** Finds the power at which this angle hits the opponent directly. */
function directPower(match, angle, ammo = 'standard') {
    for (let power = 10; power <= 100; power += 1) {
        const probe = restoreMatch(match.serialize());
        const report = shotAt(probe, angle, power, ammo);
        const other = 1 - report.by;
        if (report.damage.some(entry => entry.player === other && entry.cause === 'direkt')) return power;
    }
    return -1;
}

function isFinitePoint(entry) {
    return Number.isFinite(entry.x) && Number.isFinite(entry.y);
}

/** Everything that must hold at every moment. */
function assertSound(match, note) {
    const view = match.view(), columns = match.terrain().columns;
    assert.ok(['zug', 'runde', 'ende'].includes(view.phase), note);
    assert.ok(validColumns(columns), note + ': Gelände');
    const [a, b] = view.tanks;
    assert.ok(Math.abs(a.x - b.x) >= TANK_GAP, note + ': Panzer überlappen');
    for (const tank of view.tanks) {
        assert.ok(Number.isInteger(tank.x) && tank.x >= 36 && tank.x <= W - 36, note + ': x ' + tank.x);
        assert.ok(Number.isFinite(tank.y) && tank.y <= H - 14 + 0.01 && tank.y > -100, note + ': y ' + tank.y);
        assert.ok(Number.isInteger(tank.hp) && tank.hp >= 0 && tank.hp <= tank.maxHp, note + ': hp ' + tank.hp);
        assert.equal(tank.alive, tank.hp > 0, note);
        assert.ok(tank.fuel >= 0 && tank.fuel <= tank.maxFuel && tank.reach >= 0, note);
        assert.ok(Math.abs(tank.tilt) <= 40, note);
        for (const left of Object.values(tank.stock)) assert.ok(Number.isInteger(left) && left >= -1, note);
        for (const left of Object.values(tank.skills)) assert.ok(left === 0 || left === 1, note);
    }
    assert.ok(Number.isInteger(view.wind) && Math.abs(view.wind) <= 10, note);
    assert.equal(view.result === null, view.phase === 'zug', note);
    if (view.phase === 'zug') {
        assert.ok(a.alive && b.alive, note);
        const tank = view.tanks[view.active];
        assert.ok(AMMO.some(ammo => !ammo.harmless && tank.stock[ammo.id] !== 0), note + ': keine Munition');
        assert.notEqual(tank.stock[tank.ammo], 0, note + ': leere Munition gewählt');
    }
    for (const report of [view.last, view.shot]) {
        if (report === null) continue;
        assert.ok(report.paths.every(path => path.length <= 800 && path.length % 2 === 0 && path.every(Number.isFinite)), note);
        assert.ok(report.bursts.every(isFinitePoint) && report.damage.every(isFinitePoint) && report.moved.every(isFinitePoint), note);
        assert.match(report.text, /^[A-ZÄÖÜ0-9].*\.$/, note);
        assert.doesNotMatch(report.text, /!|undefined|NaN|null|ß/, note);
    }
}

// No name may ever lead to a wrong sentence, which is why Anna and Ben always play.
function randomWish(r) {
    return {
        names: ['Anna', 'Ben'], tanks: [r.pick(TANKS).id, r.pick(TANKS).id], land: r.pick(LANDS).id,
        rounds: r.pick([1, 3, 5]), first: r.pick([0, 1, -1]), wind: r.int(0, 3), scarce: r.chance(0.4),
        skills: r.chance(0.8), preview: r.chance(0.8), ammo: AMMO.map(ammo => ammo.id).filter(() => r.chance(0.8))
    };
}

/** A random action, including nonsensical ones. */
function randomStep(match, r) {
    const view = match.view();
    if (view.phase === 'runde') return match.nextRound();
    const pick = r();
    if (pick < 0.15) return match.drive(r.range(-50, W + 50));
    if (pick < 0.3) return match.useSkill(r.pick(SKILLS).id);
    if (pick < 0.35) return match.preview();
    match.load(r.pick(AMMO).id);
    match.aim(r.chance(0.1) ? r.pick([0, 90, 180]) : r.int(0, 180));
    match.charge(r.chance(0.1) ? r.pick([10, 100]) : r.int(10, 100));
    return match.fire(view.turn);
}

/** Shoots roughly towards the opponent so that matches also end. */
function fairStep(match, r) {
    const view = match.view();
    if (view.phase !== 'zug' || r.chance(0.3)) return randomStep(match, r);
    const me = view.tanks[view.active], other = view.tanks[1 - view.active];
    const elevation = r.int(35, 75), distance = Math.abs(other.x - me.x);
    match.load(r.pick(AMMO).id);
    match.aim(other.x > me.x ? elevation : 180 - elevation);
    const sine = Math.sin(2 * elevation * Math.PI / 180);
    match.charge(Math.max(10, Math.min(100, Math.round(100 * Math.sqrt(distance * view.gravity / 1350 / sine) * r.range(0.93, 1.05)))));
    return match.fire(view.turn);
}

// ---------------------------------------------------------------------------
// Data and language
// ---------------------------------------------------------------------------

test('Tabellen sind vollständig', () => {
    assert.deepEqual(TANKS.map(tank => tank.id), ['luchs', 'keiler', 'wisent', 'kranich']);
    assert.deepEqual(AMMO.map(ammo => ammo.id), ['standard', 'spreng', 'mehrfach', 'abprall', 'bohr', 'gelaende', 'streu', 'rauch']);
    assert.deepEqual(SKILLS.map(skill => skill.id), ['reparatur', 'schild', 'treibstoff', 'verlegung', 'verstaerkung']);
    for (const entry of [...TANKS, ...AMMO, ...SKILLS]) {
        assert.ok(entry.name.length > 0 && entry.note.length > 0 && entry.note.length <= 70, entry.id);
        assert.doesNotMatch(entry.name + entry.note, /ß|!/, entry.id);
    }
    assert.equal(ammoById('standard').stock, -1);
    assert.equal(ammoById('standard').scarce, 8);
});

test('die Regeln verwenden nur, was V4 kann, und keine ungenauen Funktionen', () => {
    for (const file of ['tanks.mjs', 'arsenal.mjs', 'ballistics.mjs', 'match.mjs']) {
        const source = readFileSync(new URL(file, RULES), 'utf8').replace(/\r/g, '');
        const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '');
        assert.doesNotMatch(code, /\?\.|\?\?|\{\s*\.\.\.|\.(?:at|flat|flatMap|findLast|replaceAll)\(|\bclass\b|fromEntries/, file);
        assert.doesNotMatch(code, /Math\.(?:random|sin|cos|tan|atan2?|exp|pow|log|hypot|cbrt)\b|\*\*|\bDate\b/, file);
        assert.doesNotMatch(source, /ß/, file);
        assert.doesNotMatch(code, /catch\s*\{|\bconsole\b|setTimeout/, file);
    }
});

// ---------------------------------------------------------------------------
// Hit area and position
// ---------------------------------------------------------------------------

test('Trefferfläche: Wanne, Turm, Drehung, Abstand', () => {
    const level = shapeOf({ x: 100, y: 200, tilt: 0 });
    assert.ok(inShape(level, 100, 199) && inShape(level, 66.5, 180) && inShape(level, 133.5, 180));
    assert.ok(!inShape(level, 65, 190) && !inShape(level, 135, 190) && !inShape(level, 100, 201));
    assert.ok(inShape(level, 100, 160) && !inShape(level, 100, 158), 'Turm bis 41 hoch');
    assert.ok(!inShape(level, 120, 165), 'neben dem Turm ist Luft');
    // Positive = clockwise: the right side is lower, the turret tilts to the right.
    const leaning = shapeOf({ x: 100, y: 200, tilt: 30 });
    assert.ok(leaning.turretX > 100);
    assert.ok(inShape(leaning, 125, 210) && !inShape(leaning, 75, 210));
    assert.equal(shapeDistance(level, 100, 190), 0);
    assert.ok(Math.abs(shapeDistance(level, 144, 190) - 10) < 1e-9);
    assert.ok(Math.abs(shapeDistance(level, 100, 149) - 10) < 1e-9);
});

test('Lage folgt dem Hang und kippt nie über 40 Grad', () => {
    const slope = createTerrain(Array.from({ length: N }, (_, i) => [[Math.max(60, 460 - Math.floor(i / 2)), 500, ROCK], [500, H, BEDROCK]]), landById('huegel'));
    const pose = poseAt(slope, 400, slope.surfaceAt(400));
    assert.ok(Math.abs(pose.slope - 14) < 1.5, 'steigt nach rechts: ' + pose.slope);
    assert.ok(Math.abs(pose.tilt + 14) < 1.5, 'rechte Seite höher = negative Drehung');
    const cliff = createTerrain(Array.from({ length: N }, (_, i) => [[i < 200 ? 400 : 100, 500, ROCK], [500, H, BEDROCK]]), landById('huegel'));
    assert.ok(Math.abs(poseAt(cliff, 390, 400).tilt) <= 40);
    const under = createTerrain(Array.from({ length: N }, () => [[200, 260, ROCK], [400, 500, SOIL], [500, H, BEDROCK]]), landById('huegel'));
    assert.equal(poseAt(under, 300, 400).y, 400, 'die Decke ist kein Boden');
});

// ---------------------------------------------------------------------------
// Ballistics
// ---------------------------------------------------------------------------

const lone = [{ x: 60, y: 400, tilt: 0 }];
const standard = ammoById('standard');

function distanceOf(terrain, x, angle, power, wind, gravity = 1) {
    const burst = shoot(makeWorld(terrain, [{ x: x, y: 400, tilt: 0 }], gravity, wind), 0, standard, angle, power).bursts[0];
    return burst.lost ? NaN : burst.x - x;
}

test('volle Stärke bei 45 Grad fliegt rund 1.25 Weltbreiten weit', () => {
    // The world is too narrow for that: at 80 % power it is 64 % of it.
    const track = distanceOf(flat(), 60, 45, 80, 0);
    assert.ok(Math.abs(track - 1.25 * W * 0.64) < 90, 'Weite ' + track);
    const moon = distanceOf(flat(), 60, 45, 50, 0, 0.4);
    assert.ok(moon > 2 * distanceOf(flat(), 60, 45, 50, 0), 'auf dem Mond deutlich weiter');
});

test('voller Wind verschiebt einen mittleren Schuss um 15 bis 25 Prozent', () => {
    for (const [angle, power] of [[45, 60], [50, 70], [135, 60]]) {
        const x = angle > 90 ? 900 : 180;
        const still = distanceOf(flat(), x, angle, power, 0);
        for (const wind of [-10, 10]) {
            const share = Math.abs(distanceOf(flat(), x, angle, power, wind) - still) / Math.abs(still);
            assert.ok(share > 0.14 && share < 0.25, angle + ' Grad: ' + share);
        }
    }
});

test('Wind und Richtung sind spiegelbildlich', () => {
    const terrain = flat();
    for (const wind of [0, 3, 7, 10]) {
        for (const angle of [20, 45, 63, 80]) {
            const right = distanceOf(terrain, 540, angle, 50, wind), left = distanceOf(terrain, 540, 180 - angle, 50, -wind);
            assert.ok(Math.abs(right + left) <= 0.21, `${wind} ${angle}: ${right} ${left}`);
        }
    }
    const up = shoot(makeWorld(terrain, [{ x: 540, y: 400, tilt: 0 }], 1, 0), 0, standard, 90, 60).bursts[0];
    assert.equal(up.x, 540, 'senkrecht ohne Wind genau zurück');
    assert.equal(up.hit, 0, 'und auf den eigenen Turm');
});

test('Grenzfälle: Winkel 0, 90, 180, Stärke 10 und 100, Panzer am Rand', () => {
    for (const x of [36, 540, W - 36]) {
        for (const angle of [0, 1, 45, 89, 90, 91, 135, 179, 180]) {
            for (const power of [10, 55, 100]) {
                for (const ammo of AMMO) {
                    for (const wind of [-10, 0, 10]) {
                        const world = makeWorld(flat(), [{ x: x, y: 400, tilt: 0 }], angle % 2 ? 1 : 0.4, wind);
                        const result = shoot(world, 0, ammo, angle, power);
                        assert.ok(result.bursts.length > 0 && result.paths.length >= result.bursts.length);
                        for (const burst of result.bursts) assert.ok(isFinitePoint(burst) && burst.x >= 0 && burst.x <= W && burst.y <= H);
                        for (const path of result.paths) assert.ok(path.length >= 2 && path.length <= 800);
                    }
                }
            }
        }
    }
});

test('kein Durchtunneln: eine Wand von 2 Einheiten hält das schnellste Geschoss auf', () => {
    for (const material of [SOIL, ROCK, WALL]) {
        for (let at = 200; at < 260; at += 7) {
            const columns = flatColumns();
            columns[at].splice(0, 1, [100, 500, material]);
            const result = shoot(makeWorld(createTerrain(columns, landById('huegel')), lone, 1, 10), 0, standard, 25, 100);
            assert.ok(Math.abs(result.bursts[0].x - (2 * at + 1)) <= 1.2, 'Einschlag bei ' + result.bursts[0].x);
        }
    }
});

test('kein Durchtunneln: jede Bahn durch die Panzerfläche trifft', () => {
    const target = { x: 700, y: 400, tilt: 0 };
    const shape = shapeOf(target);
    // Path points are rounded to 0.1.
    const deepInside = (x, y) => [-0.1, 0.1].every(dx => [-0.1, 0.1].every(dy => inShape(shape, x + dx, y + dy)));
    const world = makeWorld(flat(), [lone[0], target], 1, 0);
    let hits = 0;
    for (let power = 50; power <= 100; power += 1) {
        for (const angle of [8, 15, 30, 45, 60]) {
            const result = shoot(world, 0, standard, angle, power);
            const path = result.paths[0];
            for (let i = 0; i < path.length - 2; i += 2) assert.ok(!deepInside(path[i], path[i + 1]), 'Bahn läuft durch den Panzer');
            if (result.bursts[0].hit === 1) hits += 1;
        }
    }
    assert.ok(hits > 15, 'Treffer: ' + hits);
});

test('das Rohr im Hang: der Schuss endet sofort', () => {
    const columns = flatColumns();
    for (let i = 125; i < N; i += 1) columns[i][0][0] = 250;
    const world = makeWorld(createTerrain(columns, landById('huegel')), [{ x: 215, y: 400, tilt: 0 }, { x: 900, y: 250, tilt: 0 }], 1, 0);
    const result = shoot(world, 0, standard, 0, 100);
    assert.ok(Math.abs(result.bursts[0].x - 250) < 2);
    assert.ok(rawDamage(world.shapes, result.bursts, standard, 1).blast[0] > 0, 'und schadet dem Schützen');
});

test('Abpraller springt höchstens dreimal, Bohrer gräbt höchstens 70 weit', () => {
    const world = makeWorld(flat(), lone, 1, 0);
    const plain = shoot(world, 0, standard, 40, 55).bursts[0].x;
    const jumped = shoot(world, 0, ammoById('abprall'), 40, 55);
    assert.ok(jumped.bursts[0].x > plain + 60, 'springt weiter');
    assert.equal(jumped.bursts.length, 1);
    const soil = shoot(world, 0, ammoById('bohr'), 60, 70).bursts[0];
    assert.ok(soil.y > 440 && soil.y < 471, 'in Erde ' + soil.y);
    const rock = shoot(makeWorld(flat(400, ROCK), lone, 1, 0), 0, ammoById('bohr'), 60, 70).bursts[0];
    assert.ok(rock.y > 415 && rock.y < 431, 'in Fels ' + rock.y);
    // Behind a thin wall it detonates in the open.
    const columns = flatColumns();
    for (let i = 150; i < 158; i += 1) columns[i].splice(0, 1, [150, 500, SOIL]);
    const behind = shoot(makeWorld(createTerrain(columns, landById('huegel')), lone, 1, 0), 0, ammoById('bohr'), 20, 90).bursts[0];
    assert.ok(behind.x >= 316 && behind.x < 319, 'hinter der Wand ' + behind.x);
    const deep = shoot(makeWorld(flat(490), [{ x: 60, y: 490, tilt: 0 }], 1, 0), 0, ammoById('bohr'), 70, 70).bursts[0];
    assert.ok(deep.y < 501, 'nie in den Grundfels');
});

test('Fächer aus drei, Streugeschoss in fünf Teilen', () => {
    const world = makeWorld(flat(), lone, 1, 0);
    assert.equal(shoot(world, 0, ammoById('mehrfach'), 60, 70).bursts.length, 3);
    const spread = shoot(world, 0, ammoById('streu'), 55, 70);
    assert.equal(spread.bursts.length, 5);
    assert.equal(spread.paths.length, 6);
    const xs = spread.bursts.map(burst => burst.x);
    assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1] + 10), 'verteilt: ' + xs);
});

test('die Vorschau zeigt den Anfang der wirklichen Bahn', () => {
    const match = arena();
    match.aim(50);
    match.charge(70);
    const preview = match.preview();
    assert.ok(preview.length >= 10 && preview.length % 2 === 0);
    const length = path => {
        let sum = 0;
        for (let i = 2; i < path.length; i += 2) sum += Math.sqrt((path[i] - path[i - 2]) ** 2 + (path[i + 1] - path[i - 1]) ** 2);
        return sum;
    };
    assert.ok(Math.abs(length(preview) - 0.22 * 1350 * 0.49) < 6);
    const crane = arena({ wish: { tanks: ['kranich', 'keiler'] } });
    crane.aim(50);
    crane.charge(70);
    assert.ok(length(crane.preview()) > 1.5 * length(preview), 'Kranich sieht weiter');
    const path = shotAt(match, 50, 70).paths[0];
    for (let i = 0; i < preview.length; i += 2) {
        let near = 99;
        for (let k = 0; k < path.length - 2; k += 2) {
            const ax = path[k], ay = path[k + 1], bx = path[k + 2] - ax, by = path[k + 3] - ay;
            const t = Math.max(0, Math.min(1, ((preview[i] - ax) * bx + (preview[i + 1] - ay) * by) / (bx * bx + by * by || 1)));
            near = Math.min(near, Math.sqrt((ax + t * bx - preview[i]) ** 2 + (ay + t * by - preview[i + 1]) ** 2));
        }
        assert.ok(near < 0.5, 'Abstand ' + near);
    }
    assert.deepEqual(arena({ wish: { preview: false } }).preview(), []);
});

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

test('readWish macht aus allem gültige Einstellungen', () => {
    const plain = readWish(undefined);
    assert.deepEqual(plain.names, ['Person 1', 'Person 2']);
    assert.equal(plain.ammo.length, AMMO.length);
    for (const junk of [null, 7, 'x', [], { names: 5, tanks: 'a', colors: null, ammo: {}, wind: NaN, rounds: '3', first: 9 },
        { names: [{}, []], tanks: [1, null], land: 'nirgends', wind: 1.5, ammo: [null, 'gold'] }]) {
        const wish = readWish(junk);
        assert.deepEqual(readWish(wish), wish, 'zweimal lesen ändert nichts');
        assert.ok(wish.ammo.includes('standard'));
        assert.notEqual(wish.colors[0], wish.colors[1]);
        assert.notEqual(wish.emblems[0], wish.emblems[1]);
        assert.ok(createMatch(junk, 1).view().phase === 'zug');
    }
    for (const color of COLORS) assert.notEqual(readWish({ colors: [color, color] }).colors[1], color);
    for (const emblem of EMBLEMS) assert.notEqual(readWish({ emblems: [emblem, emblem] }).emblems[1], emblem);
    const names = readWish({ names: ['  Anna\u0000 \n Maria Magdalena ', 'anna maria mag'] }).names;
    assert.ok(names.every(name => name.length <= 14 && name === name.trim()));
    assert.notEqual(names[0].toLowerCase(), names[1].toLowerCase());
    assert.deepEqual(readWish({ names }).names, names);
    for (const seed of [undefined, NaN, -5, 1e20, Infinity, 'x', 0.5]) assert.ok(createMatch({}, seed).view());
});

test('nicht erlaubte Munition und Fähigkeiten bleiben gesperrt', () => {
    const match = arena({ wish: { ammo: ['spreng'], skills: false } });
    assert.equal(match.load('bohr').reason, 'gesperrt');
    assert.equal(match.load('gold').reason, 'munition');
    assert.ok(match.load('spreng').ok);
    assert.equal(match.useSkill('schild').reason, 'gesperrt');
    assert.equal(match.useSkill('x').reason, 'faehigkeit');
    for (const answer of [match.load('bohr'), match.useSkill('schild')]) assert.ok(answer.message.length > 5 && !answer.message.includes('!'));
});

// ---------------------------------------------------------------------------
// Damage
// ---------------------------------------------------------------------------

test('Direkttreffer standard kostet rund 30, der Zug wechselt', () => {
    const match = arena();
    const power = directPower(match, 45);
    const before = match.view();
    const report = shotAt(match, 45, power);
    const after = match.view();
    assert.equal(report.damage.length, 1);
    assert.ok(report.damage[0].amount >= 26 && report.damage[0].amount <= 34);
    assert.equal(after.tanks[1].hp, before.tanks[1].hp - report.damage[0].amount);
    assert.equal(after.active, 1);
    assert.equal(after.turn, before.turn + 1);
    assert.deepEqual(after.stats[0], { shots: 1, hits: 1, damage: report.damage[0].amount, rounds: 0, best: report.damage[0].amount });
    assert.equal(after.roundStats[1].hp, after.tanks[1].hp);
    assert.match(report.text, /^Volltreffer von Anna\. Ben verliert \d+ Lebenspunkte\.$/);
    assert.equal(after.last, report);
    assert.equal(after.shot, report);
});

test('Flächenschaden fällt linear ab, Schild halbiert ihn, Panzerung senkt ihn', () => {
    const shapes = [{ x: 200, y: 400, tilt: 0 }, { x: 800, y: 400, tilt: 0 }].map(shapeOf);
    const at = gap => rawDamage(shapes, [{ x: 800 + HULL_HALF + gap, y: 390, hit: -1, lost: false }], standard, 1).blast[1];
    assert.ok(Math.abs(at(0.001) - standard.blast) < 0.01);
    assert.ok(Math.abs(at(standard.radius / 2) - standard.blast / 2) < 0.01);
    assert.equal(at(standard.radius), 0);
    const open = arena(), power = directPower(open, 45);
    const shielded = arena({ change: state => { state.tanks[1].shield = true; } });
    const plain = shotAt(open, 45, power).damage[0].amount, half = shotAt(shielded, 45, power).damage[0].amount;
    assert.ok(Math.abs(half - plain / 2) <= 0.51 + 0.5, plain + ' ' + half);
    assert.equal(shielded.view().tanks[1].shield, false, 'der Schild ist verbraucht');
});

test('der Schild gilt einen gegnerischen Zug lang und schützt nicht vor sich selbst', () => {
    const match = arena();
    const answer = match.useSkill('schild');
    assert.ok(answer.ok && answer.report.kind === 'faehigkeit' && match.view().active === 0, 'Zug läuft weiter');
    shotAt(match, 60, 30);
    assert.equal(match.view().tanks[0].shield, true);
    shotAt(match, 120, 10);
    assert.equal(match.view().tanks[0].shield, false);
    const own = arena({ change: state => { state.tanks[0].shield = true; } });
    const self = shotAt(own, 90, 40).damage.find(entry => entry.player === 0);
    assert.ok(self.amount >= 26, 'Eigenbeschuss schadet voll: ' + self.amount);
});

test('Selbsttreffer, Selbstzerstörung und beide zerstört', () => {
    const self = shotAt(arena(), 90, 50);
    assert.equal(self.damage[0].player, 0);
    assert.match(self.text, /Anna trifft sich selbst\. Anna verliert \d+ Lebenspunkte\. Ben bleibt unversehrt\./);
    const last = arena({ change: state => { state.tanks[0].hp = 5; } });
    assert.match(shotAt(last, 90, 50).text, /Anna zerstört dabei den eigenen Panzer/);
    assert.deepEqual(last.view().result, { winner: 1, reason: 'zerstoert' });
    assert.equal(last.view().phase, 'ende');
    assert.deepEqual(last.view().score, [0, 1]);
    const both = arena({ x: [400, 474], change: state => { state.tanks.forEach(tank => { tank.hp = 1; }); } });
    const report = shotAt(both, 0, 20, 'spreng');
    assert.equal(report.text, 'Anna und Ben verlieren beide ihren Panzer.');
    assert.deepEqual(both.view().result, { winner: -1, reason: 'beide' });
    assert.equal(both.view().phase, 'runde');
    assert.deepEqual(both.view().score, [0, 0]);
});

test('Unentschieden wird zweimal wiederholt, dann entscheidet der Schaden', () => {
    const draw = (repeats, damage) => {
        const match = arena({ x: [400, 474], change: state => {
            state.repeats = repeats;
            state.tanks.forEach(tank => { tank.hp = 1; });
            state.stats[0].damage = damage[0];
            state.stats[1].damage = damage[1];
        } });
        shotAt(match, 0, 20, 'spreng');
        return match;
    };
    const match = draw(1, [0, 0]);
    assert.equal(match.view().phase, 'runde');
    assert.ok(match.nextRound().ok);
    assert.equal(match.view().round, 1, 'die Runde zählt nicht');
    assert.equal(match.view().active, 1, 'der andere beginnt');
    assert.deepEqual(draw(2, [0, 50]).view().result, { winner: 1, reason: 'punkte' });
    assert.deepEqual(draw(2, [50, 0]).view().result, { winner: 0, reason: 'punkte' });
    const lot = draw(2, [0, 0]).view();
    assert.ok([0, 1].includes(lot.result.winner) && lot.phase === 'ende', 'sonst das Los');
});

// ---------------------------------------------------------------------------
// Terrain under the tanks
// ---------------------------------------------------------------------------

test('der Boden bricht weg: Fall, Sturzschaden, neue Lage', () => {
    const match = arena({ top: 300, x: [200, 700] });
    let report = null;
    for (let power = 40; power < 90 && report === null; power += 1) {
        const probe = restoreMatch(match.serialize());
        const found = shotAt(probe, 50, power, 'gelaende');
        if (found.bursts[0].x > 685 && found.bursts[0].x < 715) report = { found, view: probe.view() };
    }
    assert.ok(report, 'Treffer nahe der Mitte');
    const fall = report.found.damage.find(entry => entry.cause === 'sturz');
    assert.ok(fall && fall.player === 1 && fall.amount >= 5 && fall.amount <= 40, JSON.stringify(report.found.damage));
    assert.ok(report.view.tanks[1].y > 340, 'tiefer: ' + report.view.tanks[1].y);
    assert.equal(report.found.moved[0].player, 1);
    assert.equal(report.found.moved[0].fromY, 300);
    assert.ok(report.found.changed[0] >= 0 && report.found.changed[1] < N);
});

test('dauernder Beschuss: kein Panzer fällt aus der Welt oder in den anderen', () => {
    for (const material of [SOIL, ROCK, 3, 4]) {
        for (const x of [[36, 110], [540, 614], [970, 1044]]) {
            let match = arena({ x, material, top: 200, wish: { tanks: ['wisent', 'wisent'] } });
            for (let n = 0; n < 24; n += 1) {
                match = restoreMatch(forged(match, state => {
                    if (state.phase !== 'zug') return;
                    state.tanks.forEach(tank => { tank.hp = 118; tank.stock.gelaende = 2; tank.stock.spreng = 3; });
                }));
                if (match.view().phase !== 'zug') break;
                shotAt(match, [90, 70, 110, 85, 95][n % 5], 20 + n, n % 3 === 2 ? 'spreng' : 'gelaende');
                assertSound(match, material + ' Schuss ' + n);
            }
        }
    }
});

test('ein Panzer rutscht am steilen Hang bis er hält, aber nie in den anderen', () => {
    const columns = Array.from({ length: N }, (_, i) => [[Math.max(100, Math.min(420, 420 - (i - 150) * 2)), 500, ROCK], [500, H, BEDROCK]]);
    const slide = other => arena({ columns, x: [360, other], change: state => {
        state.tanks[0].y = 360;
        state.tanks[1].y = other < 300 ? 420 : 100;
    } });
    const report = shotAt(slide(900), 110, 22, 'standard');
    const moved = report.moved.find(entry => entry.player === 0);
    assert.ok(moved && moved.x < 345, JSON.stringify(report.moved));
    const near = slide(286);
    shotAt(near, 110, 22, 'standard');
    assert.ok(near.view().tanks[0].x - near.view().tanks[1].x >= TANK_GAP);
});

test('Gefahr schadet am Ende des eigenen Zugs', () => {
    for (const [land, kind, place] of [['vulkan', 'lava', 'in der Lava'], ['fjord', 'wasser', 'im Wasser']]) {
        const damage = landById(land).hazard.damage;
        const match = arena({ wish: { land }, change: state => { state.hazard = { kind, level: 300, damage }; } });
        const report = shotAt(match, 60, 20);
        const entries = report.damage.filter(entry => entry.cause === 'gefahr');
        assert.equal(entries.length, 1);
        assert.equal(entries[0].player, 0, 'nur der eigene Zug zählt');
        assert.ok(report.text.includes('Anna verliert ' + place + ' ' + entries[0].amount + ' Lebenspunkte'));
        assert.equal(match.view().stats[1].damage, 0, 'kein Verdienst des Gegners');
        const dying = arena({ wish: { land }, change: state => { state.hazard = { kind, level: 300, damage }; state.tanks[0].hp = 3; } });
        shotAt(dying, 60, 20);
        assert.deepEqual(dying.view().result, { winner: 1, reason: 'zerstoert' });
        const dry = arena({ wish: { land }, change: state => { state.hazard = { kind, level: 420, damage }; } });
        assert.equal(shotAt(dry, 60, 20).damage.length, 0);
    }
});

test('Verzierung verschwindet mit dem Boden', () => {
    const match = arena({ change: state => {
        state.decor = [{ kind: 'stein', x: 500, y: 400, scale: 1 }, { kind: 'stein', x: 1000, y: 400, scale: 1 }];
    } });
    for (let power = 30; power < 70 && match.view().phase === 'zug'; power += 3) shotAt(match, match.view().active === 0 ? 45 : 135, power);
    assert.deepEqual(match.view().decor.map(item => item.x), [1000]);
});

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

test('doppelte Eingaben: fire mit altem turn schiesst nie zweimal', () => {
    const match = arena(), turn = match.view().turn;
    assert.ok(match.fire(turn).ok);
    const saved = match.serialize();
    for (const wrong of [turn, turn + 2, undefined, null, NaN, String(turn + 1)]) {
        const answer = match.fire(wrong);
        assert.equal(answer.ok, false);
        assert.equal(answer.reason, 'zug');
        assert.equal(answer.report, undefined);
    }
    assert.equal(match.serialize(), saved);
});

test('ungültige Werte verändern nichts', () => {
    const match = arena(), saved = match.serialize(), view = match.view();
    for (const value of [-1, 181, 45.5, NaN, Infinity, '45', null, undefined, {}]) assert.equal(match.aim(value).reason, 'wert');
    for (const value of [9, 101, 50.5, NaN, '50', null, undefined]) assert.equal(match.charge(value).reason, 'wert');
    for (const value of [NaN, Infinity, '300', null, undefined, {}]) assert.equal(match.drive(value).reason, 'wert');
    assert.equal(match.drive(200).reason, 'ziel');
    for (const id of [null, undefined, 'toString', '__proto__', 5]) {
        assert.equal(match.load(id).reason, 'munition');
        assert.equal(match.useSkill(id).reason, 'faehigkeit');
    }
    assert.equal(match.serialize(), saved);
    assert.equal(match.view(), view, 'dasselbe Objekt, solange sich nichts ändert');
    assert.ok(match.aim(view.tanks[0].angle).ok);
    assert.equal(match.view(), view);
    assert.ok(match.aim(33).ok);
    assert.notEqual(match.view(), view);
    assert.equal(view.tanks[0].angle, 50, 'die alte Ansicht bleibt stehen');
});

test('die Ansicht ist durch und durch eingefroren', () => {
    const match = arena();
    match.useSkill('schild');
    shotAt(match, 45, 60, 'streu');
    const check = value => {
        if (typeof value !== 'object' || value === null) return;
        assert.ok(Object.isFrozen(value));
        Object.values(value).forEach(check);
    };
    check(match.view());
    assert.equal(match.view().limit, 60);
    assert.equal(match.view().turnsLeft, 59);
});

test('jede Methode in falscher Phase', () => {
    const calls = {
        drive: match => match.drive(300), aim: match => match.aim(40), charge: match => match.charge(40),
        load: match => match.load('standard'), useSkill: match => match.useSkill('schild'), fire: match => match.fire(match.view().turn)
    };
    const lose = rounds => {
        const match = arena({ wish: { rounds }, change: state => { state.tanks[0].hp = 1; } });
        shotAt(match, 90, 40);
        return match;
    };
    for (const [phase, match] of [['runde', lose(3)], ['ende', lose(1)]]) {
        assert.equal(match.view().phase, phase);
        const saved = match.serialize();
        for (const [name, call] of Object.entries(calls)) {
            const answer = call(match);
            assert.equal(answer.ok, false, name);
            assert.equal(answer.reason, 'phase', name);
            assert.ok(answer.message.length > 0);
        }
        assert.deepEqual(match.preview(), []);
        const own = match.view().tanks[match.view().active].x;
        assert.deepEqual(match.reachable(), { from: own, to: own });
        assert.equal(match[phase === 'runde' ? 'rematch' : 'nextRound'](1).reason, 'phase');
        assert.equal(match.serialize(), saved);
    }
    const running = arena();
    assert.equal(running.nextRound().reason, 'phase');
    assert.equal(running.rematch(1).reason, 'phase');
});

test('Fahren: Treibstoff, Reichweite, Hindernisse, reachable stimmt', () => {
    const match = arena({ wish: { tanks: ['keiler', 'keiler'] } });
    assert.deepEqual(match.reachable(), { from: 110, to: 290 });
    const answer = match.drive(1000);
    assert.ok(answer.ok);
    assert.equal(answer.report.kind, 'fahrt');
    assert.deepEqual(answer.report.moved, [{ player: 0, fromX: 200, fromY: 400, x: 290, y: 400 }]);
    assert.equal(answer.report.text, 'Anna fährt 90 Meter nach rechts.');
    const view = match.view();
    assert.equal(view.active, 0, 'Fahren beendet den Zug nicht');
    assert.equal(view.tanks[0].fuel, 210);
    assert.equal(view.tanks[0].reach, 0);
    assert.equal(match.drive(400).reason, 'reichweite');
    assert.equal(match.drive(100).reason, 'reichweite');
    shotAt(match, 60, 10);
    shotAt(match, 120, 10);
    assert.equal(match.view().tanks[0].reach, 90, 'im nächsten Zug wieder frei');

    const near = arena({ x: [200, 300] });
    assert.equal(near.reachable().to, 300 - TANK_GAP);
    near.drive(500);
    assert.equal(near.view().tanks[0].x, 226);
    assert.equal(near.drive(500).reason, 'panzer');

    const edge = arena({ x: [40, 800] });
    assert.equal(edge.reachable().from, 36);

    const dry = arena({ change: state => { state.tanks[0].fuel = 10; } });
    assert.deepEqual(dry.reachable(), { from: 190, to: 210 });
    dry.drive(0);
    assert.equal(dry.drive(0).reason, 'treibstoff');

    const walled = flatColumns();
    for (let i = 125; i < 135; i += 1) walled[i].splice(0, 0, [350, 400, WALL]);
    const wall = arena({ columns: walled });
    assert.ok(wall.reachable().to < 250 - 20 && wall.reachable().to > 205, 'Wand hält auf: ' + wall.reachable().to);
    wall.drive(400);
    assert.equal(wall.drive(400).reason, 'hang');

    const roofed = flatColumns();
    for (let i = 120; i < 200; i += 1) roofed[i].splice(0, 0, [300, 372, ROCK]);
    const roof = arena({ columns: roofed });
    assert.ok(roof.reachable().to < 240 - 12, 'zu niedrige Decke');
    const high = flatColumns();
    for (let i = 120; i < 200; i += 1) high[i].splice(0, 0, [300, 340, 5]);
    assert.equal(arena({ columns: high }).reachable().to, 290, 'unter der Brücke hindurch');
    assert.ok(arena({ columns: high }).drive(290).ok);
});

test('bergauf kostet mehr und endet am steilen Hang', () => {
    const ramp = pitch => Array.from({ length: N }, (_, i) => [[Math.max(80, Math.min(400, Math.round(400 - (i - 110) * 2 * pitch))), 500, ROCK], [500, H, BEDROCK]]);
    const gentle = arena({ columns: ramp(0.3), change: state => { state.tanks[1].y = 230; } });
    gentle.drive(1000);
    const used = 300 - gentle.view().tanks[0].fuel;
    assert.ok(gentle.view().tanks[0].x > 260 && used > gentle.view().tanks[0].x - 200 + 10, 'Verbrauch ' + used);
    assert.ok(gentle.view().tanks[0].tilt < -10);
    const steep = arena({ columns: ramp(1), change: state => { state.tanks[1].y = 80; } });
    assert.ok(steep.reachable().to < 235, 'zu steil: ' + steep.reachable().to);
});

test('nach jeder Fahrt liegt der Panzer dort, wo reachable es verspricht', () => {
    const r = random(5);
    let slid = 0;
    for (let n = 0; n < 400; n += 1) {
        const match = createMatch(Object.assign(randomWish(r), { first: n % 2 }), n + 1);
        const reach = match.reachable(), x = match.view().tanks[match.view().active].x;
        assert.ok(reach.from <= x && reach.to >= x);
        for (const goal of [reach.from, reach.to]) {
            const probe = restoreMatch(match.serialize());
            if (goal === x) assert.equal(probe.drive(goal).reason, 'ziel');
            else {
                const answer = probe.drive(goal);
                assert.ok(answer.ok);
                const end = probe.view().tanks[probe.view().active].x;
                if (end !== goal) slid += 1;
                assertSound(probe, 'Fahrt ' + n);
            }
        }
    }
    assert.ok(slid < 60, 'Rutschen bleibt die Ausnahme: ' + slid);
});

test('terrain() liefert nach jeder Änderung ein neues Objekt mit dem veränderten Bereich', () => {
    const match = arena();
    const first = match.terrain();
    assert.equal(match.terrain(), first);
    match.aim(40);
    match.drive(220);
    assert.equal(match.terrain(), first, 'Fahren ändert den Boden nicht');
    const copy = first.columns.map(column => JSON.stringify(column));
    const report = shotAt(match, 45, 40);
    const second = match.terrain();
    assert.notEqual(second, first);
    assert.ok(second.revision > first.revision);
    assert.deepEqual([...second.dirty], [...report.changed]);
    second.columns.forEach((column, i) => {
        if (i < second.dirty[0] || i > second.dirty[1]) assert.equal(JSON.stringify(column), copy[i]);
    });
});

// ---------------------------------------------------------------------------
// Abilities, supplies, smoke
// ---------------------------------------------------------------------------

test('Reparatur: höchstens bis zum Maximum, beendet den Zug', () => {
    const full = arena();
    assert.equal(full.useSkill('reparatur').reason, 'voll');
    assert.equal(full.view().tanks[0].skills.reparatur, 1);
    for (const [hp, after] of [[40, 68], [90, 100]]) {
        const match = arena({ change: state => { state.tanks[0].hp = hp; } });
        const answer = match.useSkill('reparatur');
        assert.ok(answer.ok);
        assert.equal(match.view().tanks[0].hp, after);
        assert.equal(match.view().roundStats[0].hp, after);
        assert.equal(match.view().active, 1);
        assert.match(answer.report.text, /^Anna repariert den Panzer und gewinnt \d+ Lebenspunkte\.$/);
    }
});

test('Treibstoff, eine Fähigkeit je Zug, Vorrat 1', () => {
    const match = arena();
    assert.ok(match.useSkill('treibstoff').ok);
    let view = match.view();
    assert.equal(view.active, 0);
    assert.equal(view.skillUsed, true);
    assert.equal(view.tanks[0].fuel, 420);
    assert.ok(view.tanks[0].maxFuel >= 420);
    assert.equal(view.tanks[0].reach, 150);
    assert.equal(match.reachable().to, 350);
    assert.equal(match.useSkill('schild').reason, 'einmal');
    shotAt(match, 60, 10);
    shotAt(match, 120, 10);
    view = match.view();
    assert.equal(view.tanks[0].reach, 90, 'nur in diesem Zug');
    assert.equal(view.skillUsed, false);
    assert.equal(match.useSkill('treibstoff').reason, 'leer');
});

test('Notfallverlegung: eigene Hälfte, mindestens 120 entfernt, sicher, deterministisch', () => {
    let moved = 0;
    for (const land of LANDS) {
        for (let seed = 1; seed <= 25; seed += 1) {
            const make = () => createMatch({ land: land.id, first: seed % 2, wind: 0 }, seed);
            const match = make(), twin = make();
            const by = match.view().active, from = match.view().tanks[by].x, saved = match.serialize();
            const answer = match.useSkill('verlegung');
            if (!answer.ok) {
                assert.equal(answer.reason, 'platz');
                assert.equal(match.serialize(), saved);
                continue;
            }
            moved += 1;
            twin.useSkill('verlegung');
            assert.equal(twin.serialize(), match.serialize());
            const tank = match.view().tanks[by];
            assert.ok(by === 0 ? tank.x < W / 2 : tank.x > W / 2);
            assert.ok(Math.abs(tank.x - from) >= 120);
            assert.equal(match.view().active, by, 'der Zug geht weiter');
            assert.equal(match.view().skillUsed, true);
            assert.equal(answer.report.damage.length, 0);
            if (match.view().hazard) assert.ok(tank.y < match.view().hazard.level, 'nicht in der Gefahr');
            assertSound(match, land.id + seed);
        }
    }
    assert.ok(moved > 190, 'fast immer möglich: ' + moved);
});

test('Geländeverstärkung steht auf der Seite des Gegners und hält flache Schüsse ab', () => {
    const match = arena();
    const answer = match.useSkill('verstaerkung');
    assert.ok(answer.ok && match.view().active === 0);
    const columns = match.terrain().columns;
    const wall = [];
    columns.forEach((column, i) => { if (column[0][2] === WALL) wall.push(i); });
    assert.equal(wall.length, 8);
    assert.equal(wall[0] * 2, 250);
    assert.ok(wall.every(i => columns[i][0][0] === 358 && columns[i][0][1] === 400));
    const right = arena({ change: state => { state.active = 1; } });
    right.useSkill('verstaerkung');
    assert.equal(right.terrain().columns[371][0][2], WALL);
    const tight = arena({ x: [200, 290] }), saved = tight.serialize();
    assert.equal(tight.useSkill('verstaerkung').reason, 'platz');
    assert.equal(tight.serialize(), saved);
});

test('Rauch: zwei gegnerische Züge ohne Vorschau, mit Streuung', () => {
    const match = arena();
    let power = 0;
    for (let p = 40; p < 90; p += 1) {
        const probe = restoreMatch(match.serialize());
        const report = shotAt(probe, 50, p, 'rauch');
        if (Math.abs(report.bursts[0].x - 800) < 40) { power = p; break; }
    }
    const report = shotAt(match, 50, power, 'rauch');
    assert.equal(report.damage.length, 0);
    assert.equal(report.changed, null);
    assert.equal(report.bursts[0].kind, 'rauch');
    assert.equal(report.text, 'Anna hüllt Ben in Rauch.');
    assert.equal(match.view().clouds[0].left, 2);
    assert.equal(match.view().tanks[1].smoked, true);
    assert.deepEqual(match.preview(), []);
    match.aim(130);
    match.charge(60);
    const clear = restoreMatch(forged(match, state => { state.clouds = []; }));
    const landing = clear.fire(clear.view().turn).report.bursts[0].x;
    let differs = 0, wide = 0;
    for (let seed = 1; seed < 30; seed += 1) {
        const probe = restoreMatch(forged(match, state => { state.seed = seed; }));
        const x = probe.fire(probe.view().turn).report.bursts[0].x;
        if (Math.abs(x - landing) > 1) differs += 1;
        assert.ok(Math.abs(x - landing) < 170, 'höchstens 4 Grad und 8 Prozent');
        if (Math.abs(x - landing) > 35) wide += 1;
    }
    assert.ok(differs > 20, 'streut: ' + differs);
    assert.ok(wide > 8, 'verfehlt oft: ' + wide);
    match.fire(match.view().turn);
    assert.equal(match.view().clouds[0].left, 1);
    assert.ok(match.preview().length > 0, 'Anna sieht klar');
    shotAt(match, 60, 10);
    assert.deepEqual(match.preview(), []);
    shotAt(match, 120, 10);
    assert.deepEqual(match.view().clouds, []);
});

test('Vorräte sinken, leere Munition geht nicht, die Auswahl springt um', () => {
    const match = arena({ change: state => { state.tanks[0].stock.bohr = 1; } });
    shotAt(match, 60, 20, 'bohr');
    shotAt(match, 120, 20);
    const tank = match.view().tanks[0];
    assert.equal(tank.stock.bohr, 0);
    assert.equal(tank.ammo, 'standard');
    assert.equal(tank.stock.standard, -1);
    assert.equal(match.load('bohr').reason, 'leer');
});

test('knappe Munition: Notladung statt Stillstand', () => {
    const match = arena({ wish: { scarce: true, ammo: ['rauch'] } });
    assert.equal(match.view().tanks[0].stock.standard, 8);
    const start = match.view().turn;
    while (match.view().turn < start + 40) {
        const view = match.view();
        assert.equal(view.phase, 'zug');
        assert.ok(view.tanks[view.active].stock.standard > 0);
        shotAt(match, view.active === 0 ? 45 : 135, 15, 'standard');
    }
    assert.equal(match.view().tanks[0].stock.standard, 1);
    assert.equal(match.view().tanks[0].stock.rauch, 1);
});

// ---------------------------------------------------------------------------
// Rounds and match
// ---------------------------------------------------------------------------

/** Lets the named player win the current round. */
function winRound(match, winner) {
    const next = restoreMatch(forged(match, state => {
        state.active = 1 - winner;
        state.tanks[1 - winner].hp = 1;
        state.wind = 0;
        Object.assign(state.tanks[1 - winner], { angle: 90, power: 40, ammo: 'standard' });
    }));
    assert.ok(next.fire(next.view().turn).ok);
    assert.equal(next.view().result.winner, winner);
    return next;
}

test('best of 3 und 5: Punkte, Beginn, Ende, Revanche', () => {
    for (const [rounds, order, needed] of [[1, [1], 1], [3, [0, 1, 0], 2], [3, [1, 1], 2], [5, [0, 1, 1, 0, 1], 3], [5, [0, 0, 0], 3]]) {
        let match = createMatch({ land: 'huegel', wind: 0, first: 0, rounds }, 11);
        const score = [0, 0];
        order.forEach((winner, i) => {
            assert.equal(match.view().round, i + 1);
            assert.equal(match.view().needed, needed);
            match = winRound(match, winner);
            score[winner] += 1;
            assert.deepEqual(match.view().score, score);
            const last = i === order.length - 1;
            assert.equal(match.view().phase, last ? 'ende' : 'runde');
            assert.equal(match.view().stats[winner].rounds, score[winner]);
            if (last) return;
            const turn = match.view().turn, revision = match.terrain().revision;
            assert.ok(match.nextRound().ok);
            const view = match.view();
            assert.equal(view.active, 1 - winner, 'der Verlierer beginnt');
            assert.ok(view.turn > turn && match.terrain().revision > revision);
            assert.equal(view.opener, view.active);
            view.tanks.forEach((tank, k) => assert.equal(tank.hp, tank.maxHp - (k === view.opener ? STARTER_HANDICAP : 0)));
            assert.ok(view.tanks.every(tank => tank.stock.spreng === 3 && tank.skills.schild === 1));
            assert.equal(view.last, null);
            assert.deepEqual([...match.terrain().dirty], [0, N - 1]);
        });
        const turn = match.view().turn;
        assert.ok(match.rematch(99).ok);
        assert.equal(match.view().active, 1, 'in der Revanche beginnt der andere');
        assert.deepEqual(match.view().score, [0, 0]);
        assert.ok(match.view().turn > turn, 'ein alter Tipp bleibt ungültig');
        assertSound(match, 'Revanche');
    }
});

test('nach 60 Zügen entscheiden die Lebenspunkte', () => {
    const end = change => {
        const match = arena({ change: state => { state.roundTurns = 59; change(state); } });
        assert.equal(match.view().turnsLeft, 1);
        shotAt(match, 60, 35);
        return match.view();
    };
    assert.deepEqual(end(state => { state.tanks[1].hp = 70; }).result, { winner: 0, reason: 'punkte' });
    assert.deepEqual(end(state => { state.tanks[0].hp = 70; }).result, { winner: 1, reason: 'punkte' });
    const even = end(() => {});
    assert.deepEqual(even.result, { winner: -1, reason: 'punkte' });
    assert.equal(even.phase, 'runde');
    const mixed = arena({ wish: { tanks: ['luchs', 'wisent'] }, change: state => {
        state.roundTurns = 59;
        state.tanks[0].hp = 60;
        state.tanks[1].hp = 70;
    } });
    shotAt(mixed, 60, 35);
    assert.equal(mixed.view().result.winner, 0, 'anteilig, nicht absolut');
});

test('Zufallsland wechselt jede Runde, Wind ändert sich sanft und bleibt im Rahmen', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
        let match = createMatch({ land: 'zufall', rounds: 5, wind: seed % 4 }, seed), last = '';
        for (const winner of [0, 1, 0, 1]) {
            assert.notEqual(match.view().land, last);
            last = match.view().land;
            match = winRound(match, winner);
            match.nextRound();
        }
    }
    const seen = new Set();
    for (let seed = 1; seed <= 60; seed += 1) {
        const setting = seed % 4, match = createMatch({ land: seed % 2 ? 'huegel' : 'arktis', wind: setting, tanks: ['wisent', 'wisent'] }, seed);
        let before = match.view().wind;
        for (let n = 0; n < 30 && match.view().phase === 'zug'; n += 1) {
            shotAt(match, match.view().active ? 100 : 80, 10);
            const now = match.view().wind;
            assert.ok(Math.abs(now - before) <= 2 && Math.abs(now) <= [0, 4, 8, 10][setting] && !Object.is(now, -0), 'Wind ' + before + ' ' + now);
            seen.add(now);
            before = now;
        }
    }
    assert.ok(seen.has(9) || seen.has(10) || seen.has(-9) || seen.has(-10));
    assert.equal(createMatch({ land: 'mond', wind: 3 }, 5).view().wind, 0);
});

test('Kurzfassung', () => {
    const match = arena({ wish: { rounds: 3 } });
    assert.equal(match.summary(), 'Runde 1, Anna am Zug');
    let done = winRound(match, 1);
    assert.equal(done.summary(), 'Runde 1, Sieg für Ben');
    done.nextRound();
    done = winRound(done, 1);
    assert.equal(done.summary(), 'Ben gewinnt 2:0');
    assert.equal(winRound(arena(), 0).summary(), 'Anna hat gewonnen');
    assert.equal(arena().summary(), 'Zug 1, Anna am Zug');
});

test('Sätze zu Fehlschüssen', () => {
    const texts = [];
    for (let power = 10; power <= 100; power += 1) texts.push(shotAt(arena(), 45, power).text);
    const all = texts.join('\n');
    assert.match(all, /^Anna schiesst \d+ Meter zu kurz\. Ben bleibt unversehrt\.$/m);
    assert.match(all, /^Knapp daneben\. Anna schiesst \d+ Meter zu kurz\. Ben bleibt unversehrt\.$/m);
    assert.match(all, /^Knapp daneben\. Anna schiesst \d+ Meter zu weit\. Ben bleibt unversehrt\.$/m);
    assert.match(all, /Volltreffer von Anna/);
    assert.match(all, /nah genug/);
    assert.match(all, /über das Spielfeld hinaus/);
    for (const text of texts) assert.ok(text.includes('Anna') && text.includes('Ben'), text);
});

// ---------------------------------------------------------------------------
// Save
// ---------------------------------------------------------------------------

test('Wiederherstellung nach jedem Zug: danach identischer Verlauf', () => {
    for (let game = 1; game <= 12; game += 1) {
        const r = random(hash(game, 4, 2));
        const match = createMatch(randomWish(r), game);
        for (let step = 0; step < 60 && match.view().phase !== 'ende'; step += 1) {
            const saved = match.serialize();
            const twin = restoreMatch(saved);
            assert.ok(twin, 'Spiel ' + game + ' Schritt ' + step);
            assert.equal(twin.serialize(), saved);
            assert.deepEqual(twin.view(), match.view());
            assert.deepEqual(twin.reachable(), match.reachable());
            assert.deepEqual(twin.preview(), match.preview());
            const state = r.state(), same = random(state);
            const a = fairStep(match, r), b = fairStep(twin, same);
            assert.deepEqual(a, b);
            assert.equal(twin.serialize(), match.serialize());
            assert.equal(twin.summary(), match.summary());
        }
    }
});

test('beschädigte Spielstände geben null', () => {
    const match = arena();
    shotAt(match, 45, 60, 'streu');
    const good = match.serialize();
    for (const junk of [undefined, null, 5, {}, [], '', '{}', '[]', 'null', '"x"', '{"schema":1}', '{"schema":1,"check":0,"data":{}}', 'x'.repeat(5000)]) {
        assert.equal(restoreMatch(junk), null);
    }
    for (let cut = 0; cut < good.length; cut += 97) assert.equal(restoreMatch(good.slice(0, cut)), null);
    for (let at = 40; at < good.length; at += 211) {
        const digit = good[at] === '1' ? '2' : '1';
        assert.equal(restoreMatch(good.slice(0, at) + digit + good.slice(at + 1)), good[at] === digit ? match : null, 'Stelle ' + at);
    }
    assert.equal(restoreMatch(good.replace('"schema":1', '"schema":2')), null);
});

test('inhaltlich falsche Stände mit richtiger Prüfsumme geben null', () => {
    const base = arena({ wish: { rounds: 3 } });
    const bad = {
        'x als Text': state => { state.tanks[0].x = '200'; },
        'y null': state => { state.tanks[0].y = null; },
        'NaN wird null': state => { state.tanks[1].tilt = NaN; },
        'Panzer fehlt': state => { state.tanks.pop(); },
        'Panzer überlappen': state => { state.tanks[1].x = 230; },
        'Panzer ausserhalb': state => { state.tanks[1].x = 5000; },
        'zu viel Leben': state => { state.tanks[0].hp = 1000; },
        'tot, aber am Zug': state => { state.tanks[0].hp = 0; state.tanks[0].alive = false; },
        'lebt ohne Leben': state => { state.tanks[0].hp = 0; },
        'Vorrat zu gross': state => { state.tanks[0].stock.spreng = 99; },
        'Vorrat fehlt': state => { delete state.tanks[0].stock.spreng; },
        'standard begrenzt': state => { state.tanks[0].stock.standard = 4; },
        'unbekannte Munition': state => { state.tanks[0].ammo = 'gold'; },
        'leere Munition gewählt': state => { state.tanks[0].ammo = 'bohr'; state.tanks[0].stock.bohr = 0; },
        'Winkel krumm': state => { state.tanks[0].angle = 44.5; },
        'Winkel zu gross': state => { state.tanks[0].angle = 200; },
        'Stärke null': state => { state.tanks[0].power = 0; },
        'Phase unbekannt': state => { state.phase = 'pause'; },
        'Ende ohne Ergebnis': state => { state.phase = 'ende'; },
        'Ergebnis im Zug': state => { state.result = { winner: 0, reason: 'punkte' }; },
        'Stand passt nicht zur Runde': state => { state.score = [1, 0]; },
        'Runde zu gross': state => { state.round = 9; },
        'Zug negativ': state => { state.turn = -4; },
        'aktiv 2': state => { state.active = 2; },
        'Wind zu stark': state => { state.wind = 9; },
        'Wind krumm': state => { state.wind = 0.5; },
        'Land unbekannt': state => { state.land = 'atlantis'; },
        'Land passt nicht zum Wunsch': state => { state.land = 'mond'; },
        'Gefahr kaputt': state => { state.hazard = { kind: 'lava' }; },
        'Verzierung kaputt': state => { state.decor = [{ x: 4 }]; },
        'Wolke kaputt': state => { state.clouds = [{ x: 1, y: 1, r: 1e9, left: 2, by: 0 }]; },
        'Bericht kaputt': state => { state.last = { kind: 'schuss' }; },
        'Statistik negativ': state => { state.stats[0].shots = -1; },
        'mehr Treffer als Schüsse': state => { state.stats[0].hits = 5; },
        'Wunsch kaputt': state => { state.wish.rounds = 2; },
        'Wunsch mit gleichen Farben': state => { state.wish.colors = ['rot', 'rot']; },
        'Felder vertauscht': state => { const wind = state.wind; state.wind = state.phase; state.phase = wind; },
        'Panzer und Statistik vertauscht': state => { const tanks = state.tanks; state.tanks = state.stats; state.stats = tanks; },
        'Feld zu viel': state => { state.extra2 = 1; },
        'Seed fehlt': state => { delete state.seed; },
        'Spalte fehlt': (state, data) => { data.terrain.columns.pop(); },
        'Spalte leer': (state, data) => { data.terrain.columns[5] = []; },
        'Spalte verkehrt': (state, data) => { data.terrain.columns[5].reverse(); },
        'Gelände null': (state, data) => { data.terrain = null; },
        'Revision Text': (state, data) => { data.revision = '1'; }
    };
    for (const [name, change] of Object.entries(bad)) assert.equal(restoreMatch(forged(base, change)), null, name);
    assert.ok(restoreMatch(forged(base, () => {})));
});

test('zufällig verfälschte Stände: null oder eine spielbare Partie, nie eine Ausnahme', () => {
    const r = random(31);
    const junk = [null, -1, 0, 1, 2, 1e9, 0.5, '', 'x', [], {}, true, false, 'standard', 500];
    let accepted = 0;
    for (let n = 0; n < 2 * GAMES; n += 1) {
        const source = createMatch(randomWish(r), 1 + n % 40);
        if (n % 3) fairStep(source, r);
        const payload = forged(source, (state, data) => {
            let node = r.chance(0.9) ? state : data;
            for (let depth = 0; depth < 6; depth += 1) {
                const key = r.pick(Object.keys(node));
                if (key === undefined) return;
                if (typeof node[key] === 'object' && node[key] !== null && r.chance(0.8) && Object.keys(node[key]).length > 0) node = node[key];
                else {
                    node[key] = r.pick(junk);
                    return;
                }
            }
        });
        const match = restoreMatch(payload);
        if (match === null) continue;
        accepted += 1;
        for (let step = 0; step < 4; step += 1) {
            if (match.view().phase === 'ende') break;
            fairStep(match, r);
            match.reachable();
            match.preview();
            match.summary();
        }
        assert.ok(match.serialize().length > 0);
    }
    assert.ok(accepted > 0);
});

// ---------------------------------------------------------------------------
// Endurance run
// ---------------------------------------------------------------------------

test('Zufallspartien: keine Ausnahme, kein Hänger, immer ein gültiger Zustand', () => {
    let finished = 0, steps = 0, repeats = 0;
    for (let game = 1; game <= GAMES; game += 1) {
        const r = random(hash(game, 1, 1));
        const match = createMatch(Object.assign(randomWish(r), game % 5 ? { rounds: 1 } : {}), game);
        const wild = game % 4 === 0;
        let turn = 0;
        for (let step = 0; step < 1500 && match.view().phase !== 'ende'; step += 1) {
            const phase = match.view().phase;
            if (wild) randomStep(match, r); else fairStep(match, r);
            const view = match.view();
            assert.ok(view.turn >= turn);
            turn = view.turn;
            steps += 1;
            if (phase === 'runde') repeats += 1;
            if (step % 7 === 0 || view.phase !== 'zug') assertSound(match, 'Spiel ' + game + ' Schritt ' + step);
        }
        assert.equal(match.view().phase, 'ende', 'Spiel ' + game + ' endet');
        const view = match.view();
        assert.ok(view.score[view.result.winner] === view.needed);
        assertSound(match, 'Spiel ' + game);
        finished += 1;
    }
    assert.equal(finished, GAMES);
    assert.ok(steps > 8 * GAMES && repeats > GAMES / 30);
});

test('jeder Panzer liegt immer so, wie es der Boden unter ihm verlangt', () => {
    for (let game = 1; game <= 120; game += 1) {
        const r = random(hash(game, 8, 8)), match = createMatch(randomWish(r), game);
        for (let step = 0; step < 30 && match.view().phase === 'zug'; step += 1) {
            fairStep(match, r);
            const view = match.view(), ground = createTerrain(match.terrain().columns, landById(view.land));
            view.tanks.forEach((tank, i) => {
                const pose = poseAt(ground, tank.x, tank.y);
                assert.ok(Math.abs(pose.y - tank.y) < 0.02 && Math.abs(pose.tilt - tank.tilt) < 0.02,
                    `Spiel ${game} Schritt ${step} Panzer ${i}: ${tank.y} ${tank.tilt} statt ${pose.y} ${pose.tilt}`);
                assert.equal(view.roundStats[i].hp, tank.hp);
            });
        }
    }
});

test('gleiche Eingaben ergeben die gleiche Partie', () => {
    for (let seed = 1; seed <= 8; seed += 1) {
        const run = () => {
            const r = random(seed), match = createMatch(randomWish(r), seed);
            for (let step = 0; step < 40 && match.view().phase !== 'ende'; step += 1) fairStep(match, r);
            return match.serialize();
        };
        assert.equal(run(), run());
    }
});

test('fire() bleibt schnell', () => {
    const times = [];
    let slow = 0;
    for (let game = 1; game <= 60; game += 1) {
        const r = random(game + 900), match = createMatch({ land: LANDS[game % 8].id, rounds: 1, tanks: ['wisent', 'kranich'] }, game);
        for (let n = 0; n < 20 && match.view().phase === 'zug'; n += 1) {
            match.load(r.pick(AMMO).id);
            match.aim(r.int(20, 160));
            match.charge(r.int(30, 100));
            // The same shot three times, the fastest counts, the limit grows with the load on the machine.
            const saved = match.serialize();
            let best = Infinity;
            for (const twin of [restoreMatch(saved), restoreMatch(saved), match]) {
                const start = performance.now();
                twin.fire(twin.view().turn);
                best = Math.min(best, performance.now() - start);
            }
            times.push(best);
            if (n === 0) slow += slowness() / 60;
        }
    }
    const warm = times.slice(100).sort((a, b) => a - b);
    const mean = warm.reduce((sum, time) => sum + time, 0) / warm.length;
    const high = warm[Math.floor(warm.length * 0.99)];
    console.log(`fire(): Mittel ${mean.toFixed(2)} ms, 99 % unter ${high.toFixed(2)} ms, höchstens ${warm[warm.length - 1].toFixed(2)} ms, Last ${slow.toFixed(1)}`);
    assert.ok(mean < 5 * slow, 'Mittel ' + mean);
    assert.ok(high < 25 * slow, '99 % ' + high);
});
